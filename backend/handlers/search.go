package handlers

import (
	"io"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/happyeveryday/backend/database"
	"github.com/happyeveryday/backend/models"
	"github.com/happyeveryday/backend/utils"
	"github.com/vitali-fedulov/images4"
)

type ImageSearchResult struct {
	MediaFile models.MediaFile `json:"media_file"`
	Album     models.Album     `json:"album"`
}

func SearchByImage(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file is required"})
		return
	}
	f, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open uploaded file"})
		return
	}
	defer f.Close()

	fileData, err := io.ReadAll(f)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read file data"})
		return
	}

	searchIcon, err := utils.ComputeImageHash(fileData)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to process image format"})
		return
	}
	var allMedia []models.MediaFile
	if err := database.DB.Find(&allMedia).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query database"})
		return
	}

	var results []ImageSearchResult

	for _, media := range allMedia {
		dbIcon := images4.IconT(media.ImageHash)
		if utils.CompareHashes(searchIcon, dbIcon) {
			var album models.Album
			database.DB.First(&album, media.AlbumID)
			results = append(results, ImageSearchResult{
				MediaFile: media,
				Album:     album,
			})
		}
	}

	c.JSON(http.StatusOK, results)
}
