package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/happyeveryday/backend/database"
	"github.com/happyeveryday/backend/models"
)

func GetAlbums(c *gin.Context) {
	var albums []models.Album
	if err := database.DB.Preload("Files").Find(&albums).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve albums"})
		return
	}
	type AlbumResponse struct {
		ID        uint      `json:"id"`
		Name      string    `json:"name"`
		ParentID  *uint     `json:"parent_id"`
		FileCount int       `json:"file_count"`
		CoverURL  string    `json:"cover_url"`
		CreatedAt time.Time `json:"created_at"`
		TotalSize int64     `json:"total_size"`
	}

	var response []AlbumResponse
	for _, a := range albums {
		cover := ""
		var totalSize int64 = 0
		if len(a.Files) > 0 {
			cover = a.Files[0].FileURL
			for _, f := range a.Files {
				totalSize += f.FileSize
			}
		}
		response = append(response, AlbumResponse{
			ID:        a.ID,
			Name:      a.Name,
			ParentID:  a.ParentID,
			FileCount: len(a.Files),
			CoverURL:  cover,
			CreatedAt: a.CreatedAt,
			TotalSize: totalSize,
		})
	}

	c.JSON(http.StatusOK, response)
}
func CreateAlbum(c *gin.Context) {
	var album models.Album
	if err := c.ShouldBindJSON(&album); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&album).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create album"})
		return
	}

	c.JSON(http.StatusCreated, album)
}
func UpdateAlbum(c *gin.Context) {
	id := c.Param("id")
	var album models.Album

	if err := database.DB.First(&album, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Album not found"})
		return
	}

	if err := c.ShouldBindJSON(&album); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Save(&album).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update album"})
		return
	}

	c.JSON(http.StatusOK, album)
}
func DeleteAlbum(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Where("parent_id = ?", id).Delete(&models.Album{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete sub-albums"})
		return
	}
	if err := database.DB.Delete(&models.Album{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete album"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Album deleted successfully"})
}
