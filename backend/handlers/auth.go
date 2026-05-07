package handlers

import (
	"net/http"
	"regexp"
	"time"

	"ipam-backend/config"
	"ipam-backend/middleware"
	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	log "github.com/sirupsen/logrus"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Username    string `json:"username" binding:"required,min=3,max=64"`
	Password    string `json:"password" binding:"required,min=6,max=128"`
	DisplayName string `json:"display_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
}

type UpdateProfileRequest struct {
	DisplayName string `json:"display_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
}

type ChangePasswordRequest struct {
	OldPassword string `json:"old_password" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=6,max=128"`
}

func Login(db *gorm.DB, cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req LoginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入用户名和密码"})
			return
		}

		var user models.User
		if err := db.Where("username = ?", req.Username).First(&user).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "用户名或密码错误"})
			return
		}

		if user.Status != 1 {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "账户已被禁用，请联系管理员"})
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "用户名或密码错误"})
			return
		}

		claims := &middleware.Claims{
			UserID:   user.ID,
			Username: user.Username,
			IsAdmin:  user.IsAdmin,
			RegisteredClaims: jwt.RegisteredClaims{
				ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
				IssuedAt:  jwt.NewNumericDate(time.Now()),
			},
		}

		token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
		tokenStr, err := token.SignedString([]byte(cfg.JWTSecret))
		if err != nil {
			log.Errorf("生成JWT失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "登录失败，请稍后重试"})
			return
		}

		c.JSON(http.StatusOK, models.APIResponse{
			Code:    200,
			Message: "登录成功",
			Data: gin.H{
				"token": tokenStr,
				"user": gin.H{
					"id":           user.ID,
					"username":     user.Username,
					"display_name": user.DisplayName,
					"email":        user.Email,
					"phone":        user.Phone,
					"is_admin":     user.IsAdmin,
				},
			},
		})
	}
}

func Register(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req RegisterRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写完整的注册信息（用户名至少3位，密码至少6位）"})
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

		hashedPass, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			log.Errorf("密码加密失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "注册失败，请稍后重试"})
			return
		}

		user := models.User{
			Username:    req.Username,
			Password:    string(hashedPass),
			DisplayName: req.DisplayName,
			Email:       req.Email,
			Phone:       req.Phone,
			IsAdmin:     false,
			Status:      1,
		}
		if user.DisplayName == "" {
			user.DisplayName = req.Username
		}

		if err := db.Create(&user).Error; err != nil {
			log.Errorf("创建用户失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "注册失败，请稍后重试"})
			return
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "注册成功"})
	}
}

func GetProfile(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		var user models.User
		if err := db.First(&user, userID).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户不存在"})
			return
		}

		c.JSON(http.StatusOK, models.APIResponse{
			Code: 200,
			Data: gin.H{
				"id":           user.ID,
				"username":     user.Username,
				"display_name": user.DisplayName,
				"email":        user.Email,
				"phone":        user.Phone,
				"is_admin":     user.IsAdmin,
				"status":       user.Status,
				"created_at":   user.CreatedAt,
			},
		})
	}
}

func UpdateProfile(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		var req UpdateProfileRequest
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

		updates := map[string]interface{}{
			"display_name": req.DisplayName,
			"email":        req.Email,
			"phone":        req.Phone,
		}

		if err := db.Model(&models.User{}).Where("id = ?", userID).Updates(updates).Error; err != nil {
			log.Errorf("更新用户信息失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "更新失败，请稍后重试"})
			return
		}

		var user models.User
		db.First(&user, userID)

		c.JSON(http.StatusOK, models.APIResponse{
			Code:    200,
			Message: "更新成功",
			Data: gin.H{
				"id":           user.ID,
				"username":     user.Username,
				"display_name": user.DisplayName,
				"email":        user.Email,
				"phone":        user.Phone,
				"is_admin":     user.IsAdmin,
			},
		})
	}
}

func ChangePassword(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		var req ChangePasswordRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请输入旧密码和新密码（新密码至少6位）"})
			return
		}

		var user models.User
		if err := db.First(&user, userID).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "用户不存在"})
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.OldPassword)); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "旧密码错误"})
			return
		}

		hashedPass, _ := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
		db.Model(&user).Update("password", string(hashedPass))

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "密码修改成功"})
	}
}

func isValidEmail(email string) bool {
	re := regexp.MustCompile(`^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$`)
	return re.MatchString(email)
}

func isValidPhone(phone string) bool {
	re := regexp.MustCompile(`^1[3-9]\d{9}$`)
	return re.MatchString(phone)
}
