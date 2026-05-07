package middleware

import (
	"time"

	"github.com/gin-gonic/gin"
	log "github.com/sirupsen/logrus"
)

func LoggerMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		method := c.Request.Method

		c.Next()

		latency := time.Since(start)
		status := c.Writer.Status()
		clientIP := c.ClientIP()

		entry := log.WithFields(log.Fields{
			"status":  status,
			"method":  method,
			"path":    path,
			"ip":      clientIP,
			"latency": latency.String(),
		})

		if status >= 500 {
			entry.Error("服务器错误")
		} else if status >= 400 {
			entry.Warn("客户端错误")
		} else {
			entry.Info("请求完成")
		}
	}
}
