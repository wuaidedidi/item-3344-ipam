package database

import (
	"ipam-backend/models"

	log "github.com/sirupsen/logrus"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func Seed(db *gorm.DB) {
	var count int64
	db.Model(&models.User{}).Count(&count)
	if count > 0 {
		ensureAdminPassword(db)
		log.Info("数据库已有数据，跳过初始化填充")
		return
	}

	log.Info("开始初始化演示数据...")

	adminPass, _ := bcrypt.GenerateFromPassword([]byte("123456"), bcrypt.DefaultCost)
	userPass, _ := bcrypt.GenerateFromPassword([]byte("user123"), bcrypt.DefaultCost)

	admin := models.User{
		Username:    "admin",
		Password:    string(adminPass),
		DisplayName: "系统管理员",
		Email:       "admin@ipam.local",
		Phone:       "13800000001",
		IsAdmin:     true,
		Status:      1,
	}
	db.Create(&admin)

	user1 := models.User{
		Username:    "zhangsan",
		Password:    string(userPass),
		DisplayName: "张三",
		Email:       "zhangsan@ipam.local",
		Phone:       "13800000002",
		IsAdmin:     false,
		Status:      1,
	}
	db.Create(&user1)

	user2 := models.User{
		Username:    "lisi",
		Password:    string(userPass),
		DisplayName: "李四",
		Email:       "lisi@ipam.local",
		Phone:       "13800000003",
		IsAdmin:     false,
		Status:      1,
	}
	db.Create(&user2)

	ug1 := models.UserGroup{Name: "网络运维组", Description: "负责网络设备和IP地址日常运维管理"}
	db.Create(&ug1)
	ug2 := models.UserGroup{Name: "开发测试组", Description: "负责开发和测试环境的IP资源使用"}
	db.Create(&ug2)

	db.Create(&models.UserUserGroup{UserID: user1.ID, UserGroupID: ug1.ID})
	db.Create(&models.UserUserGroup{UserID: user2.ID, UserGroupID: ug2.ID})

	g1 := models.Group{Name: "办公网络", Description: "公司办公区域网络IP段"}
	db.Create(&g1)
	g2 := models.Group{Name: "服务器网络", Description: "数据中心服务器IP段"}
	db.Create(&g2)
	g3 := models.Group{Name: "开发测试网络", Description: "开发和测试环境专用IP段"}
	db.Create(&g3)
	g4 := models.Group{Name: "访客网络", Description: "来访人员和临时设备使用的网络"}
	db.Create(&g4)

	s1 := models.Subnet{CIDR: "192.168.1.0/24", Name: "办公区A段", Description: "一楼办公区", Gateway: "192.168.1.1", DNS: "8.8.8.8", VLAN: "VLAN10"}
	db.Create(&s1)
	s2 := models.Subnet{CIDR: "192.168.2.0/24", Name: "办公区B段", Description: "二楼办公区", Gateway: "192.168.2.1", DNS: "8.8.8.8", VLAN: "VLAN20"}
	db.Create(&s2)
	s3 := models.Subnet{CIDR: "10.0.1.0/24", Name: "服务器段A", Description: "Web服务器集群", Gateway: "10.0.1.1", DNS: "114.114.114.114", VLAN: "VLAN100"}
	db.Create(&s3)
	s4 := models.Subnet{CIDR: "10.0.2.0/24", Name: "服务器段B", Description: "数据库服务器集群", Gateway: "10.0.2.1", DNS: "114.114.114.114", VLAN: "VLAN101"}
	db.Create(&s4)
	s5 := models.Subnet{CIDR: "172.16.0.0/24", Name: "开发环境段", Description: "开发人员工作站", Gateway: "172.16.0.1", DNS: "8.8.8.8", VLAN: "VLAN200"}
	db.Create(&s5)
	s6 := models.Subnet{CIDR: "172.16.1.0/24", Name: "测试环境段", Description: "自动化测试设备", Gateway: "172.16.1.1", DNS: "8.8.8.8", VLAN: "VLAN201"}
	db.Create(&s6)
	s7 := models.Subnet{CIDR: "192.168.100.0/24", Name: "访客WiFi段", Description: "访客无线网络", Gateway: "192.168.100.1", DNS: "8.8.8.8", VLAN: "VLAN300"}
	db.Create(&s7)

	db.Create(&models.GroupSubnet{GroupID: g1.ID, SubnetID: s1.ID})
	db.Create(&models.GroupSubnet{GroupID: g1.ID, SubnetID: s2.ID})
	db.Create(&models.GroupSubnet{GroupID: g2.ID, SubnetID: s3.ID})
	db.Create(&models.GroupSubnet{GroupID: g2.ID, SubnetID: s4.ID})
	db.Create(&models.GroupSubnet{GroupID: g3.ID, SubnetID: s5.ID})
	db.Create(&models.GroupSubnet{GroupID: g3.ID, SubnetID: s6.ID})
	db.Create(&models.GroupSubnet{GroupID: g4.ID, SubnetID: s7.ID})

	db.Create(&models.UserGroupPermission{UserGroupID: ug1.ID, GroupID: g1.ID, Permission: "write"})
	db.Create(&models.UserGroupPermission{UserGroupID: ug1.ID, GroupID: g2.ID, Permission: "write"})
	db.Create(&models.UserGroupPermission{UserGroupID: ug2.ID, GroupID: g3.ID, Permission: "write"})
	db.Create(&models.UserGroupPermission{UserGroupID: ug2.ID, GroupID: g1.ID, Permission: "read"})

	db.Create(&models.UserPermission{UserID: user1.ID, GroupID: g4.ID, Permission: "read"})
	db.Create(&models.UserPermission{UserID: user2.ID, GroupID: g4.ID, Permission: "read"})

	ipRecords := []models.IPAddress{
		{IPAddr: "192.168.1.10", GroupID: g1.ID, UserName: "王经理", Department: "行政部", Contact: "13900001001", Description: "行政部经理办公电脑", Status: 1},
		{IPAddr: "192.168.1.11", GroupID: g1.ID, UserName: "陈秘书", Department: "行政部", Contact: "13900001002", Description: "行政部秘书工位", Status: 1},
		{IPAddr: "192.168.1.20", IPEnd: "192.168.1.30", GroupID: g1.ID, UserName: "财务部", Department: "财务部", Contact: "13900001010", Description: "财务部办公区域IP段", Status: 1},
		{IPAddr: "192.168.2.10", GroupID: g1.ID, UserName: "刘总监", Department: "市场部", Contact: "13900002001", Description: "市场部总监办公电脑", Status: 1},
		{IPAddr: "10.0.1.10", GroupID: g2.ID, UserName: "Web服务器01", Department: "IT运维部", Contact: "13900003001", Description: "Nginx负载均衡服务器", Status: 1},
		{IPAddr: "10.0.1.11", GroupID: g2.ID, UserName: "Web服务器02", Department: "IT运维部", Contact: "13900003001", Description: "应用服务器", Status: 1},
		{IPAddr: "10.0.2.10", GroupID: g2.ID, UserName: "MySQL主库", Department: "IT运维部", Contact: "13900003002", Description: "MySQL主数据库服务器", Status: 1},
		{IPAddr: "10.0.2.11", GroupID: g2.ID, UserName: "MySQL从库", Department: "IT运维部", Contact: "13900003002", Description: "MySQL从数据库服务器", Status: 1},
		{IPAddr: "172.16.0.10", GroupID: g3.ID, UserName: "开发工位01", Department: "研发部", Contact: "13900004001", Description: "前端开发工位", Status: 1},
		{IPAddr: "172.16.0.11", GroupID: g3.ID, UserName: "开发工位02", Department: "研发部", Contact: "13900004002", Description: "后端开发工位", Status: 1},
		{IPAddr: "172.16.1.10", IPEnd: "172.16.1.20", GroupID: g3.ID, UserName: "自动化测试集群", Department: "测试部", Contact: "13900004010", Description: "Jenkins CI/CD测试节点", Status: 1},
	}
	for _, ip := range ipRecords {
		db.Create(&ip)
	}

	log.Info("演示数据初始化完成")
}

func ensureAdminPassword(db *gorm.DB) {
	var admin models.User
	if err := db.Where("username = ?", "admin").First(&admin).Error; err != nil {
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(admin.Password), []byte("123456")); err != nil {
		newPass, _ := bcrypt.GenerateFromPassword([]byte("123456"), bcrypt.DefaultCost)
		db.Model(&admin).Update("password", string(newPass))
		log.Info("已重置管理员密码")
	}
}
