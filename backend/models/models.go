package models

import "time"

type User struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	Username    string    `json:"username" gorm:"uniqueIndex;size:64;not null"`
	Password    string    `json:"-" gorm:"size:256;not null"`
	DisplayName string    `json:"display_name" gorm:"size:128"`
	Email       string    `json:"email" gorm:"size:128"`
	Phone       string    `json:"phone" gorm:"size:32"`
	IsAdmin     bool      `json:"is_admin" gorm:"default:false"`
	Status      int       `json:"status" gorm:"default:1"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type UserGroup struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	Name        string    `json:"name" gorm:"uniqueIndex;size:128;not null"`
	Description string    `json:"description" gorm:"size:512"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type UserUserGroup struct {
	ID          uint `json:"id" gorm:"primaryKey"`
	UserID      uint `json:"user_id" gorm:"index;not null"`
	UserGroupID uint `json:"user_group_id" gorm:"index;not null"`
}

type Group struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	Name        string    `json:"name" gorm:"uniqueIndex;size:128;not null"`
	Description string    `json:"description" gorm:"size:512"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Subnet struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	CIDR        string    `json:"cidr" gorm:"size:64;not null"`
	Name        string    `json:"name" gorm:"size:128;not null"`
	Description string    `json:"description" gorm:"size:512"`
	Gateway     string    `json:"gateway" gorm:"size:64"`
	DNS         string    `json:"dns" gorm:"size:256"`
	VLAN        string    `json:"vlan" gorm:"size:32"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type GroupSubnet struct {
	ID       uint `json:"id" gorm:"primaryKey"`
	GroupID  uint `json:"group_id" gorm:"index;not null"`
	SubnetID uint `json:"subnet_id" gorm:"index;not null"`
}

type IPAddress struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	IPAddr      string    `json:"ip_addr" gorm:"size:64;not null"`
	IPEnd       string    `json:"ip_end" gorm:"size:64"`
	GroupID     uint      `json:"group_id" gorm:"index;not null"`
	UserName    string    `json:"user_name" gorm:"size:128"`
	Department  string    `json:"department" gorm:"size:256"`
	Contact     string    `json:"contact" gorm:"size:256"`
	Description string    `json:"description" gorm:"size:512"`
	Status      int       `json:"status" gorm:"default:1"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type UserPermission struct {
	ID         uint   `json:"id" gorm:"primaryKey"`
	UserID     uint   `json:"user_id" gorm:"index;not null"`
	GroupID    uint   `json:"group_id" gorm:"index;not null"`
	Permission string `json:"permission" gorm:"size:16;not null"`
}

type UserGroupPermission struct {
	ID          uint   `json:"id" gorm:"primaryKey"`
	UserGroupID uint   `json:"user_group_id" gorm:"index;not null"`
	GroupID     uint   `json:"group_id" gorm:"index;not null"`
	Permission  string `json:"permission" gorm:"size:16;not null"`
}

type APIResponse struct {
	Code    int         `json:"code"`
	Message string      `json:"message"`
	Data    interface{} `json:"data"`
}
