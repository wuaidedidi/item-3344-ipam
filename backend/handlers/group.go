package handlers

import (
	"net/http"
	"strconv"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
	"gorm.io/gorm"
)

type GroupRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
}

type UpdateGroupSubnetsRequest struct {
	SubnetIDs []uint `json:"subnet_ids"`
}

func ListGroups(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var groups []models.Group
		if err := db.Order("id ASC").Find(&groups).Error; err != nil {
			log.Errorf("查询分组列表失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "查询失败"})
			return
		}

		type GroupWithSubnets struct {
			models.Group
			SubnetCount int `json:"subnet_count"`
			IPCount     int `json:"ip_count"`
		}

		var result []GroupWithSubnets
		for _, g := range groups {
			var sc int64
			db.Model(&models.GroupSubnet{}).Where("group_id = ?", g.ID).Count(&sc)
			var ic int64
			db.Model(&models.IPAddress{}).Where("group_id = ?", g.ID).Count(&ic)
			result = append(result, GroupWithSubnets{
				Group:       g,
				SubnetCount: int(sc),
				IPCount:     int(ic),
			})
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: result})
	}
}

func CreateGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req GroupRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入分组名称"})
			return
		}

		var exists int64
		db.Model(&models.Group{}).Where("name = ?", req.Name).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "分组名称已存在"})
			return
		}

		g := models.Group{Name: req.Name, Description: req.Description}
		if err := db.Create(&g).Error; err != nil {
			log.Errorf("创建分组失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "创建失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "分组创建成功", Data: g})
	}
}

func UpdateGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var g models.Group
		if err := db.First(&g, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "分组不存在"})
			return
		}

		var req GroupRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入分组名称"})
			return
		}

		var exists int64
		db.Model(&models.Group{}).Where("name = ? AND id != ?", req.Name, id).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "分组名称已存在"})
			return
		}

		db.Model(&g).Updates(map[string]interface{}{
			"name":        req.Name,
			"description": req.Description,
		})
		db.First(&g, id)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "更新成功", Data: g})
	}
}

func DeleteGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var g models.Group
		if err := db.First(&g, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "分组不存在"})
			return
		}

		var ipCount int64
		db.Model(&models.IPAddress{}).Where("group_id = ?", id).Count(&ipCount)
		if ipCount > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "该分组下有IP地址记录，无法删除，请先移除IP记录"})
			return
		}

		tx := db.Begin()
		tx.Where("group_id = ?", id).Delete(&models.GroupSubnet{})
		tx.Where("group_id = ?", id).Delete(&models.UserPermission{})
		tx.Where("group_id = ?", id).Delete(&models.UserGroupPermission{})
		if err := tx.Delete(&g).Error; err != nil {
			tx.Rollback()
			log.Errorf("删除分组失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "删除失败"})
			return
		}
		tx.Commit()
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "分组已删除"})
	}
}

func GetGroupSubnets(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)

		var gs []models.GroupSubnet
		db.Where("group_id = ?", id).Find(&gs)

		var subnetIDs []uint
		for _, g := range gs {
			subnetIDs = append(subnetIDs, g.SubnetID)
		}

		var subnets []models.Subnet
		if len(subnetIDs) > 0 {
			db.Where("id IN ?", subnetIDs).Find(&subnets)
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: subnets})
	}
}

func UpdateGroupSubnets(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)

		var req UpdateGroupSubnetsRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请求参数错误"})
			return
		}

		tx := db.Begin()
		tx.Where("group_id = ?", id).Delete(&models.GroupSubnet{})
		for _, sid := range req.SubnetIDs {
			tx.Create(&models.GroupSubnet{
				GroupID:  uint(id),
				SubnetID: sid,
			})
		}
		tx.Commit()

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "网段分配更新成功"})
	}
}
