package handlers

import (
	"net/http"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func GetMyPermissions(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)

		if isAdmin {
			var groups []models.Group
			db.Find(&groups)
			type PermItem struct {
				GroupID    uint   `json:"group_id"`
				GroupName  string `json:"group_name"`
				Permission string `json:"permission"`
				Source     string `json:"source"`
			}
			var result []PermItem
			for _, g := range groups {
				result = append(result, PermItem{
					GroupID:    g.ID,
					GroupName:  g.Name,
					Permission: "write",
					Source:     "admin",
				})
			}
			c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: result})
			return
		}

		permMap := getEffectivePermissions(db, userID)

		type PermItem struct {
			GroupID    uint   `json:"group_id"`
			GroupName  string `json:"group_name"`
			Permission string `json:"permission"`
			Source     string `json:"source"`
		}
		var result []PermItem
		for groupID, perm := range permMap {
			var g models.Group
			if db.First(&g, groupID).Error == nil {
				result = append(result, PermItem{
					GroupID:    groupID,
					GroupName:  g.Name,
					Permission: perm,
					Source:     "merged",
				})
			}
		}

		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: result})
	}
}

func getEffectivePermissions(db *gorm.DB, userID uint) map[uint]string {
	permMap := make(map[uint]string)

	var directPerms []models.UserPermission
	db.Where("user_id = ?", userID).Find(&directPerms)
	for _, p := range directPerms {
		permMap[p.GroupID] = p.Permission
	}

	var uugs []models.UserUserGroup
	db.Where("user_id = ?", userID).Find(&uugs)
	for _, uug := range uugs {
		var ugPerms []models.UserGroupPermission
		db.Where("user_group_id = ?", uug.UserGroupID).Find(&ugPerms)
		for _, p := range ugPerms {
			existing, ok := permMap[p.GroupID]
			if !ok {
				permMap[p.GroupID] = p.Permission
			} else if existing == "read" && p.Permission == "write" {
				permMap[p.GroupID] = "write"
			}
		}
	}

	return permMap
}

func getUserGroupPermission(db *gorm.DB, userID, groupID uint) string {
	perms := getEffectivePermissions(db, userID)
	if perm, ok := perms[groupID]; ok {
		return perm
	}
	return ""
}

func getAccessibleGroupIDs(db *gorm.DB, userID uint) []uint {
	perms := getEffectivePermissions(db, userID)
	var ids []uint
	for gid := range perms {
		ids = append(ids, gid)
	}
	return ids
}
