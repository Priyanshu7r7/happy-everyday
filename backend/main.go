package main

import (
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/happyeveryday/backend/database"
	"github.com/happyeveryday/backend/handlers"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found. Using default environment variables.")
	}
	database.ConnectDB()

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowAllOrigins:  true,
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	r.Static("/uploads", "./uploads")
	api := r.Group("/api")
	{
		api.GET("/albums", handlers.GetAlbums)
		api.POST("/albums", handlers.CreateAlbum)
		api.PUT("/albums/:id", handlers.UpdateAlbum)
		api.DELETE("/albums/:id", handlers.DeleteAlbum)

		api.GET("/albums/:id/files", handlers.GetFilesByAlbum)
		api.POST("/upload", handlers.UploadFile)
		api.POST("/search/image", handlers.SearchByImage)

		api.DELETE("/media/:id", handlers.DeleteMedia)
		api.PUT("/media/:id", handlers.UpdateMedia)
		api.POST("/media/bulk-delete", handlers.BulkDeleteMedia)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8082"
	}

	log.Printf("Server starting on port %s...\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
