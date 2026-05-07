package handlers

import (
	"net/http"
	"strconv"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
	"gorm.io/gorm"
)

type SubnetRequest struct {
	CIDR        string `json:"cidr" binding:"required"`
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
	Gateway     string `json:"gateway"`
	DNS         string `json:"dns"`
	VLAN        string `json:"vlan"`
}

func ListSubnets(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var subnets []models.Subnet
		if err := db.Order("id ASC").Find(&subnets).Error; err != nil {
			log.Errorf("查询网段列表失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "查询失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: subnets})
	}
}

func CreateSubnet(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req SubnetRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写网段CIDR和名称"})
			return
		}

		if !isValidCIDR(req.CIDR) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "CIDR格式不正确，例如: 192.168.1.0/24"})
			return
		}

		var exists int64
		db.Model(&models.Subnet{}).Where("cidr = ?", req.CIDR).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "该网段已存在"})
			return
		}

		s := models.Subnet{
			CIDR:        req.CIDR,
			Name:        req.Name,
			Description: req.Description,
			Gateway:     req.Gateway,
			DNS:         req.DNS,
			VLAN:        req.VLAN,
		}
		if err := db.Create(&s).Error; err != nil {
			log.Errorf("创建网段失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "创建失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "网段创建成功", Data: s})
	}
}

func UpdateSubnet(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var s models.Subnet
		if err := db.First(&s, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "网段不存在"})
			return
		}

		var req SubnetRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写网段CIDR和名称"})
			return
		}

		if !isValidCIDR(req.CIDR) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "CIDR格式不正确，例如: 192.168.1.0/24"})
			return
		}

		var exists int64
		db.Model(&models.Subnet{}).Where("cidr = ? AND id != ?", req.CIDR, id).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "该网段已存在"})
			return
		}

		db.Model(&s).Updates(map[string]interface{}{
			"cidr":        req.CIDR,
			"name":        req.Name,
			"description": req.Description,
			"gateway":     req.Gateway,
			"dns":         req.DNS,
			"vlan":        req.VLAN,
		})
		db.First(&s, id)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "更新成功", Data: s})
	}
}

func DeleteSubnet(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var s models.Subnet
		if err := db.First(&s, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "网段不存在"})
			return
		}

		var gsCount int64
		db.Model(&models.GroupSubnet{}).Where("subnet_id = ?", id).Count(&gsCount)
		if gsCount > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "该网段已分配到分组，无法删除，请先解除分配"})
			return
		}

		if err := db.Delete(&s).Error; err != nil {
			log.Errorf("删除网段失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "删除失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "网段已删除"})
	}
}
