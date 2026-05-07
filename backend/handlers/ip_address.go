package handlers

import (
	"encoding/binary"
	"fmt"
	"net"
	"net/http"
	"strconv"

	"ipam-backend/models"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
	"gorm.io/gorm"
)

type IPAddressRequest struct {
	IPAddr      string `json:"ip_addr" binding:"required"`
	IPEnd       string `json:"ip_end"`
	GroupID     uint   `json:"group_id" binding:"required"`
	UserName    string `json:"user_name"`
	Department  string `json:"department"`
	Contact     string `json:"contact"`
	Description string `json:"description"`
	Status      int    `json:"status"`
}

func ListIPAddresses(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)
		groupIDStr := c.Query("group_id")

		query := db.Model(&models.IPAddress{}).Order("id ASC")

		if groupIDStr != "" {
			gid, err := strconv.ParseUint(groupIDStr, 10, 64)
			if err == nil {
				query = query.Where("group_id = ?", gid)
			}
		}

		if !isAdmin {
			accessibleGroups := getAccessibleGroupIDs(db, userID)
			if len(accessibleGroups) == 0 {
				c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: []models.IPAddress{}})
				return
			}
			query = query.Where("group_id IN ?", accessibleGroups)
		}

		var ips []models.IPAddress
		if err := query.Find(&ips).Error; err != nil {
			log.Errorf("查询IP地址失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "查询失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Data: ips})
	}
}

func CreateIPAddress(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)

		var req IPAddressRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写IP地址和所属分组"})
			return
		}

		if net.ParseIP(req.IPAddr) == nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "IP地址格式不正确"})
			return
		}
		if req.IPEnd != "" && net.ParseIP(req.IPEnd) == nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "结束IP地址格式不正确"})
			return
		}

		if req.IPEnd != "" {
			startIP := ipToUint32(net.ParseIP(req.IPAddr))
			endIP := ipToUint32(net.ParseIP(req.IPEnd))
			if endIP <= startIP {
				c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "结束IP必须大于起始IP"})
				return
			}
		}

		if !isAdmin {
			perm := getUserGroupPermission(db, userID, req.GroupID)
			if perm != "write" {
				c.JSON(http.StatusOK, models.APIResponse{Code: 403, Message: "您没有该分组的写入权限"})
				return
			}
		}

		if err := validateIPInGroupSubnets(db, req.IPAddr, req.IPEnd, req.GroupID); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: err.Error()})
			return
		}

		if req.Status == 0 {
			req.Status = 1
		}

		ip := models.IPAddress{
			IPAddr:      req.IPAddr,
			IPEnd:       req.IPEnd,
			GroupID:     req.GroupID,
			UserName:    req.UserName,
			Department:  req.Department,
			Contact:     req.Contact,
			Description: req.Description,
			Status:      req.Status,
		}
		if err := db.Create(&ip).Error; err != nil {
			log.Errorf("创建IP记录失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "创建失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "IP地址添加成功", Data: ip})
	}
}

func UpdateIPAddress(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)

		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var existing models.IPAddress
		if err := db.First(&existing, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "IP记录不存在"})
			return
		}

		var req IPAddressRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "请填写IP地址和所属分组"})
			return
		}

		if net.ParseIP(req.IPAddr) == nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "IP地址格式不正确"})
			return
		}
		if req.IPEnd != "" && net.ParseIP(req.IPEnd) == nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "结束IP地址格式不正确"})
			return
		}

		if req.IPEnd != "" {
			startIP := ipToUint32(net.ParseIP(req.IPAddr))
			endIP := ipToUint32(net.ParseIP(req.IPEnd))
			if endIP <= startIP {
				c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "结束IP必须大于起始IP"})
				return
			}
		}

		if !isAdmin {
			perm := getUserGroupPermission(db, userID, existing.GroupID)
			if perm != "write" {
				c.JSON(http.StatusOK, models.APIResponse{Code: 403, Message: "您没有该分组的写入权限"})
				return
			}
			if req.GroupID != existing.GroupID {
				perm2 := getUserGroupPermission(db, userID, req.GroupID)
				if perm2 != "write" {
					c.JSON(http.StatusOK, models.APIResponse{Code: 403, Message: "您没有目标分组的写入权限"})
					return
				}
			}
		}

		if err := validateIPInGroupSubnets(db, req.IPAddr, req.IPEnd, req.GroupID); err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: err.Error()})
			return
		}

		if req.Status == 0 {
			req.Status = 1
		}

		db.Model(&existing).Updates(map[string]interface{}{
			"ip_addr":     req.IPAddr,
			"ip_end":      req.IPEnd,
			"group_id":    req.GroupID,
			"user_name":   req.UserName,
			"department":  req.Department,
			"contact":     req.Contact,
			"description": req.Description,
			"status":      req.Status,
		})

		db.First(&existing, id)
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "更新成功", Data: existing})
	}
}

func DeleteIPAddress(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("user_id").(uint)
		isAdmin := c.MustGet("is_admin").(bool)

		id, err := strconv.ParseUint(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 400, Message: "无效的ID"})
			return
		}

		var ip models.IPAddress
		if err := db.First(&ip, id).Error; err != nil {
			c.JSON(http.StatusOK, models.APIResponse{Code: 404, Message: "IP记录不存在"})
			return
		}

		if !isAdmin {
			perm := getUserGroupPermission(db, userID, ip.GroupID)
			if perm != "write" {
				c.JSON(http.StatusOK, models.APIResponse{Code: 403, Message: "您没有该分组的写入权限"})
				return
			}
		}

		if err := db.Delete(&ip).Error; err != nil {
			log.Errorf("删除IP记录失败: %v", err)
			c.JSON(http.StatusOK, models.APIResponse{Code: 500, Message: "删除失败"})
			return
		}
		c.JSON(http.StatusOK, models.APIResponse{Code: 200, Message: "IP记录已删除"})
	}
}

func validateIPInGroupSubnets(db *gorm.DB, ipAddr, ipEnd string, groupID uint) error {
	var groupSubnets []models.GroupSubnet
	db.Where("group_id = ?", groupID).Find(&groupSubnets)

	if len(groupSubnets) == 0 {
		return fmt.Errorf("该分组未分配任何网段，无法添加IP地址")
	}

	var subnetIDs []uint
	for _, gs := range groupSubnets {
		subnetIDs = append(subnetIDs, gs.SubnetID)
	}

	var subnets []models.Subnet
	db.Where("id IN ?", subnetIDs).Find(&subnets)

	startIP := net.ParseIP(ipAddr)
	if !isIPInSubnets(startIP, subnets) {
		return fmt.Errorf("IP地址 %s 不在该分组的网段范围内", ipAddr)
	}

	if ipEnd != "" {
		endIP := net.ParseIP(ipEnd)
		if !isIPInSubnets(endIP, subnets) {
			return fmt.Errorf("结束IP地址 %s 不在该分组的网段范围内", ipEnd)
		}
	}

	return nil
}

func isIPInSubnets(ip net.IP, subnets []models.Subnet) bool {
	for _, s := range subnets {
		_, network, err := net.ParseCIDR(s.CIDR)
		if err != nil {
			continue
		}
		if network.Contains(ip) {
			return true
		}
	}
	return false
}

func ipToUint32(ip net.IP) uint32 {
	ip = ip.To4()
	if ip == nil {
		return 0
	}
	return binary.BigEndian.Uint32(ip)
}

func isValidCIDR(cidr string) bool {
	_, _, err := net.ParseCIDR(cidr)
	return err == nil
}
