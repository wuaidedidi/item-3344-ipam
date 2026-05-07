package config

import "os"

type Config struct {
	DBPath    string
	JWTSecret string
	Port      string
}

func Load() *Config {
	cfg := &Config{
		DBPath:    getEnv("DB_PATH", "./data/ipam.db"),
		JWTSecret: getEnv("JWT_SECRET", "ipam-default-jwt-secret-key"),
		Port:      getEnv("PORT", "8000"),
	}
	return cfg
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
