package handlers

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/happyeveryday/backend/database"
	"github.com/happyeveryday/backend/models"
	"github.com/happyeveryday/backend/utils"
)

func UploadFile(c *gin.Context) {
	albumID := c.PostForm("album_id")
	if albumID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "album_id is required"})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file is required"})
		return
	}

	filename := filepath.Base(file.Filename)
	uniqueFilename := fmt.Sprintf("%d_%s", time.Now().UnixNano(), filename)
	uploadPath := fmt.Sprintf("uploads/%s", uniqueFilename)

	if err := c.SaveUploadedFile(file, uploadPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
		return
	}
	fileURL := fmt.Sprintf("/uploads/%s", uniqueFilename)
	var album models.Album
	if err := database.DB.First(&album, albumID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Album not found"})
		return
	}
	fileData, err := os.ReadFile(uploadPath)
	var imageHash models.HashIcon
	if err == nil {
		if icon, hashErr := utils.ComputeImageHash(fileData); hashErr == nil {
			imageHash = models.HashIcon(icon)
		}
	}

	media := models.MediaFile{
		AlbumID:   album.ID,
		Filename:  filename,
		FileURL:   fileURL,
		ImageHash: imageHash,
		FileSize:  file.Size,
	}

	if err := database.DB.Create(&media).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file metadata"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "File uploaded successfully", "file": media})
}
func GetFilesByAlbum(c *gin.Context) {
	albumID := c.Param("id")
	var files []models.MediaFile

	if err := database.DB.Where("album_id = ?", albumID).Find(&files).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve files"})
		return
	}

	c.JSON(http.StatusOK, files)
}
func DeleteMedia(c *gin.Context) {
	id := c.Param("id")
	var media models.MediaFile

	if err := database.DB.First(&media, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Media not found"})
		return
	}
	filePath := "." + media.FileURL
	_ = os.Remove(filePath)

	if err := database.DB.Delete(&media).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete DB record"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Deleted successfully"})
}
func BulkDeleteMedia(c *gin.Context) {
	var request struct {
		IDs []uint `json:"ids"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	if len(request.IDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No IDs provided"})
		return
	}

	var mediaFiles []models.MediaFile
	if err := database.DB.Where("id IN ?", request.IDs).Find(&mediaFiles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve files"})
		return
	}
	for _, m := range mediaFiles {
		filePath := "." + m.FileURL
		_ = os.Remove(filePath)
	}
	if err := database.DB.Where("id IN ?", request.IDs).Delete(&models.MediaFile{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete DB records"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Bulk deletion successful"})
}

func UpdateMedia(c *gin.Context) {
	id := c.Param("id")
	var request struct {
		Filename string `json:"filename"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	if request.Filename == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Filename is required"})
		return
	}

	var media models.MediaFile
	if err := database.DB.First(&media, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Media not found"})
		return
	}

	media.Filename = request.Filename
	if err := database.DB.Save(&media).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update media"})
		return
	}

	c.JSON(http.StatusOK, media)
}
