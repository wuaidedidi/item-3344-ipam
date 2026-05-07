package handlers

import (
	"net/http"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func GetDashboardStats(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)

		var totalIPs, totalSubnets, totalGroups, totalUsers int64

		if isAdmin {
			db.Model(&models.IPAddress{}).Count(&totalIPs)
			db.Model(&models.Subnet{}).Count(&totalSubnets)
			db.Model(&models.Group{}).Count(&totalGroups)
			db.Model(&models.User{}).Count(&totalUsers)
		} else {
			accessibleGroups := getAccessibleGroupIDs(db, userID)
			if len(accessibleGroups) > 0 {
				db.Model(&models.IPAddress{}).Where("group_id IN ?", accessibleGroups).Count(&totalIPs)
				var subnetIDs []uint
				db.Model(&models.GroupSubnet{}).Where("group_id IN ?", accessibleGroups).Pluck("subnet_id", &subnetIDs)
				totalSubnets = int64(len(subnetIDs))
			}
			totalGroups = int64(len(accessibleGroups))
			totalUsers = 0
		}

		var recentIPs []models.IPAddress
		ipQuery := db.Order("created_at DESC").Limit(5)
		if !isAdmin {
			accessibleGroups := getAccessibleGroupIDs(db, userID)
			if len(accessibleGroups) > 0 {
				ipQuery = ipQuery.Where("group_id IN ?", accessibleGroups)
			} else {
				ipQuery = ipQuery.Where("1 = 0")
			}
		}
		ipQuery.Find(&recentIPs)

		c.JSON(http.StatusOK, models.APIResponse{
			Code: 200,
			Data: gin.H{
				"total_ips":     totalIPs,
				"total_subnets": totalSubnets,
				"total_groups":  totalGroups,
				"total_users":   totalUsers,
				"recent_ips":    recentIPs,
			},
		})
	}
}
