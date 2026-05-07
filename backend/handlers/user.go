package handlers

import (
	"net/http"
	"strconv"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type CreateUserRequest struct {
	Username    string `json:"username" binding:"required,min=3,max=64"`
	Password    string `json:"password" binding:"required,min=6,max=128"`
	DisplayName string `json:"display_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
	IsAdmin     bool   `json:"is_admin"`
}

type UpdateUserRequest struct {
	DisplayName string `json:"display_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
	IsAdmin     *bool  `json:"is_admin"`
	Status      *int   `json:"status"`
}

func ListUsers(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var users []models.User
		if err := db.Order("id ASC").Find(&users).Error; err != nil {
			log.Errorf("查询用户列表失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "查询失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: users})
	}
}

func CreateUser(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req CreateUserRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写完整信息（用户名至少3位，密码至少6位）"})
			return
		}

		if req.Email != "" && !isValidEmail(req.Email) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "邮箱格式不正确"})
			return
		}
		if req.Phone != "" && !isValidPhone(req.Phone) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "手机号格式不正确"})
			return
		}

		var exists int64
		db.Model(&models.User{}).Where("username = ?", req.Username).Count(&exists)
		if exists > 0 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "用户名已存在"})
			return
		}

		hashedPass, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		user := models.User{
			Username:    req.Username,
			Password:    string(hashedPass),
			DisplayName: req.DisplayName,
			Email:       req.Email,
			Phone:       req.Phone,
			IsAdmin:     req.IsAdmin,
			Status:      1,
		}
		if user.DisplayName == "" {
			user.DisplayName = req.Username
		}

		if err := db.Create(&user).Error; err != nil {
			log.Errorf("创建用户失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "创建用户失败"})
			return
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "用户创建成功", Data: user})
	}
}

func UpdateUser(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的用户ID"})
			return
		}

		currentUserID := c.MustGet("user_id").(uint)

		var user models.User
		if err := db.First(&user, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户不存在"})
			return
		}

		var req UpdateUserRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请求参数错误"})
			return
		}

		if req.Email != "" && !isValidEmail(req.Email) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "邮箱格式不正确"})
			return
		}
		if req.Phone != "" && !isValidPhone(req.Phone) {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "手机号格式不正确"})
			return
		}

		if uint(id) == currentUserID {
			if req.IsAdmin != nil && !*req.IsAdmin {
				c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "不能取消自己的管理员权限"})
				return
			}
			if req.Status != nil && *req.Status != 1 {
				c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "不能禁用自己的账户"})
				return
			}
		}

		updates := map[string]interface{}{
			"display_name": req.DisplayName,
			"email":        req.Email,
			"phone":        req.Phone,
		}
		if req.IsAdmin != nil {
			updates["is_admin"] = *req.IsAdmin
		}
		if req.Status != nil {
			updates["status"] = *req.Status
		}

		if err := db.Model(&user).Updates(updates).Error; err != nil {
			log.Errorf("更新用户失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "更新失败"})
			return
		}

		db.First(&user, id)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "更新成功", Data: user})
	}
}

func DeleteUser(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的用户ID"})
			return
		}

		currentUserID := c.MustGet("user_id").(uint)
		if uint(id) == currentUserID {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "不能删除自己的账户"})
			return
		}

		var user models.User
		if err := db.First(&user, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户不存在"})
			return
		}

		tx := db.Begin()
		tx.Where("user_id = ?", id).Delete(&models.UserPermission{})
		tx.Where("user_id = ?", id).Delete(&models.UserUserGroup{})
		if err := tx.Delete(&user).Error; err != nil {
			tx.Rollback()
			log.Errorf("删除用户失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "删除失败"})
			return
		}
		tx.Commit()

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "用户已删除"})
	}
}

func GetUserPermissions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)
		var perms []models.UserPermission
		db.Where("user_id = ?", id).Find(&perms)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: perms})
	}
}

type UpdatePermissionsRequest struct {
	Permissions []struct {
		GroupID    uint   `json:"group_id"`
		Permission string `json:"permission"`
	} `json:"permissions"`
}

func UpdateUserPermissions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)

		var req UpdatePermissionsRequest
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
		tx.Where("user_id = ?", id).Delete(&models.UserPermission{})
		for _, p := range req.Permissions {
			tx.Create(&models.UserPermission{
				UserID:     uint(id),
				GroupID:    p.GroupID,
				Permission: p.Permission,
			})
		}
		tx.Commit()

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "权限更新成功"})
	}
}

func GetUserUserGroups(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)
		var uugs []models.UserUserGroup
		db.Where("user_id = ?", id).Find(&uugs)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: uugs})
	}
}

type UpdateUserGroupsRequest struct {
	UserGroupIDs []uint `json:"user_group_ids"`
}

func UpdateUserUserGroups(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, _ := strconv.ParseUint(c.Param("id"), 10, 64)

		var req UpdateUserGroupsRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请求参数错误"})
			return
		}

		tx := db.Begin()
		tx.Where("user_id = ?", id).Delete(&models.UserUserGroup{})
		for _, ugID := range req.UserGroupIDs {
			tx.Create(&models.UserUserGroup{
				UserID:      uint(id),
				UserGroupID: ugID,
			})
		}
		tx.Commit()

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "用户组分配更新成功"})
	}
}
