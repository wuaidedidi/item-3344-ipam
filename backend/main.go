package main

import (
	"os"

	"ipam-backend/config"
	"ipam-backend/database"
	"ipam-backend/handlers"
	"ipam-backend/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
)

func init() {
	log.SetFormatter(&log.TextFormatter{
		FullTimestamp:   true,
		TimestampFormat: "2006-01-02 15:04:05",
	})
	log.SetOutput(os.Stdout)
	log.SetLevel(log.InfoLevel)
}

func main() {
	cfg := config.Load()

	db, err := database.InitDB(cfg.DBPath)
	if err != nil {
		log.Fatalf("数据库初始化失败: %v", err)
	}

	database.Seed(db)

	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(middleware.LoggerMiddleware())
	r.Use(cors.New(cors.Config{
		AllowAllOrigins:  true,
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: false,
	}))

	api := r.Group("/api")
	{
		api.POST("/auth/login", handlers.Login(db, cfg))
		api.POST("/auth/register", handlers.Register(db))

		auth := api.Group("")
		auth.Use(middleware.AuthMiddleware(cfg))
		{
			auth.GET("/auth/me", handlers.GetProfile(db))
			auth.PUT("/auth/profile", handlers.UpdateProfile(db))
			auth.PUT("/auth/password", handlers.ChangePassword(db))

			auth.GET("/dashboard/stats", handlers.GetDashboardStats(db))

			auth.GET("/users", middleware.AdminOnly(), handlers.ListUsers(db))
			auth.POST("/users", middleware.AdminOnly(), handlers.CreateUser(db))
			auth.PUT("/users/:id", middleware.AdminOnly(), handlers.UpdateUser(db))
			auth.DELETE("/users/:id", middleware.AdminOnly(), handlers.DeleteUser(db))
			auth.GET("/users/:id/permissions", middleware.AdminOnly(), handlers.GetUserPermissions(db))
			auth.PUT("/users/:id/permissions", middleware.AdminOnly(), handlers.UpdateUserPermissions(db))
			auth.GET("/users/:id/user-groups", middleware.AdminOnly(), handlers.GetUserUserGroups(db))
			auth.PUT("/users/:id/user-groups", middleware.AdminOnly(), handlers.UpdateUserUserGroups(db))

			auth.GET("/user-groups", middleware.AdminOnly(), handlers.ListUserGroups(db))
			auth.POST("/user-groups", middleware.AdminOnly(), handlers.CreateUserGroup(db))
			auth.PUT("/user-groups/:id", middleware.AdminOnly(), handlers.UpdateUserGroup(db))
			auth.DELETE("/user-groups/:id", middleware.AdminOnly(), handlers.DeleteUserGroup(db))
			auth.GET("/user-groups/:id/permissions", middleware.AdminOnly(), handlers.GetUserGroupPermissions(db))
			auth.PUT("/user-groups/:id/permissions", middleware.AdminOnly(), handlers.UpdateUserGroupPermissions(db))
			auth.GET("/user-groups/:id/members", middleware.AdminOnly(), handlers.GetUserGroupMembers(db))

			auth.GET("/groups", handlers.ListGroups(db))
			auth.POST("/groups", middleware.AdminOnly(), handlers.CreateGroup(db))
			auth.PUT("/groups/:id", middleware.AdminOnly(), handlers.UpdateGroup(db))
			auth.DELETE("/groups/:id", middleware.AdminOnly(), handlers.DeleteGroup(db))
			auth.GET("/groups/:id/subnets", handlers.GetGroupSubnets(db))
			auth.PUT("/groups/:id/subnets", middleware.AdminOnly(), handlers.UpdateGroupSubnets(db))

			auth.GET("/subnets", handlers.ListSubnets(db))
			auth.POST("/subnets", middleware.AdminOnly(), handlers.CreateSubnet(db))
			auth.PUT("/subnets/:id", middleware.AdminOnly(), handlers.UpdateSubnet(db))
			auth.DELETE("/subnets/:id", middleware.AdminOnly(), handlers.DeleteSubnet(db))

			auth.GET("/ip-addresses", handlers.ListIPAddresses(db))
			auth.POST("/ip-addresses", handlers.CreateIPAddress(db))
			auth.PUT("/ip-addresses/:id", handlers.UpdateIPAddress(db))
			auth.DELETE("/ip-addresses/:id", handlers.DeleteIPAddress(db))

			auth.GET("/my-permissions", handlers.GetMyPermissions(db))
		}
	}

	log.Infof("IPAM 后端服务启动在端口 %s", cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("服务启动失败: %v", err)
	}
}
