package handlers

import (
	"net/http"
	"strconv"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
	"gorm.io/gorm"
)

type UserGroupRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
}

func ListUserGroups(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var groups []models.UserGroup
		if err := db.Order("id ASC").Find(&groups).Error; err != nil {
			log.Errorf("查询用户组列表失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "查询失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: groups})
	}
}

func CreateUserGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req UserGroupRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入用户组名称"})
			return
		}

		var exists int64
		db.Model(&models.UserGroup{}).Where("name = ?", req.Name).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "用户组名称已存在"})
			return
		}

		ug := models.UserGroup{Name: req.Name, Description: req.Description}
		if err := db.Create(&ug).Error; err != nil {
			log.Errorf("创建用户组失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "创建失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "用户组创建成功", Data: ug})
	}
}

func UpdateUserGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var ug models.UserGroup
		if err := db.First(&ug, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户组不存在"})
			return
		}

		var req UserGroupRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入用户组名称"})
			return
		}

		var exists int64
		db.Model(&models.UserGroup{}).Where("name = ? AND id != ?", req.Name, id).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "用户组名称已存在"})
			return
		}

		db.Model(&ug).Updates(map[string]interface{}{
			"name":        req.Name,
			"description": req.Description,
		})
		db.First(&ug, id)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "更新成功", Data: ug})
	}
}

func DeleteUserGroup(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var ug models.UserGroup
		if err := db.First(&ug, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户组不存在"})
			return
		}

		var memberCount int64
		db.Model(&models.UserUserGroup{}).Where("user_group_id = ?", id).Count(&memberCount)
		if memberCount > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "该用户组下有成员，无法删除，请先移除成员"})
			return
		}

		tx := db.Begin()
		tx.Where("user_group_id = ?", id).Delete(&models.UserGroupPermission{})
		tx.Where("user_group_id = ?", id).Delete(&models.UserUserGroup{})
		if err := tx.Delete(&ug).Error; err != nil {
			tx.Rollback()
			log.Errorf("删除用户组失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "删除失败"})
			return
		}
		tx.Commit()
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "用户组已删除"})
	}
}

type UpdateUGPermissionsRequest struct {
	Permissions []struct {
		GroupID    uint   `json:"group_id"`
		Permission string `json:"permission"`
	} `json:"permissions"`
}

func GetUserGroupPermissions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)
		var perms []models.UserGroupPermission
		db.Where("user_group_id = ?", id).Find(&perms)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: perms})
	}
}

func UpdateUserGroupPermissions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)

		var req UpdateUGPermissionsRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请求参数错误"})
			return
		}

		for _, p := range req.Permissions {
			if p.Permission != "read" && p.Permission != "write" {
				c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "权限类型只能是 read 或 write"})
				return
			}
		}

		tx := db.Begin()
		tx.Where("user_group_id = ?", id).Delete(&models.UserGroupPermission{})
		for _, p := range req.Permissions {
			tx.Create(&models.UserGroupPermission{
				UserGroupID: uint(id),
				GroupID:     p.GroupID,
				Permission:  p.Permission,
			})
		}
		tx.Commit()

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "权限更新成功"})
	}
}

func GetUserGroupMembers(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)
		var uugs []models.UserUserGroup
		db.Where("user_group_id = ?", id).Find(&uugs)

		var userIDs []uint
		for _, uug := range uugs {
			userIDs = append(userIDs, uug.UserID)
		}

		var users []models.User
		if len(userIDs) > 0 {
			db.Where("id IN ?", userIDs).Find(&users)
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: users})
	}
}
