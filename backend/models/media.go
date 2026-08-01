package models

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"

	"github.com/vitali-fedulov/images4"
)

type HashIcon images4.IconT

func (h *HashIcon) Scan(value interface{}) error {
	if value == nil {
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		str, ok := value.(string)
		if !ok {
			return errors.New("Failed to unmarshal JSON value")
		}
		bytes = []byte(str)
	}
	return json.Unmarshal(bytes, h)
}
func (h HashIcon) Value() (driver.Value, error) {
	return json.Marshal(h)
}

type MediaFile struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	AlbumID   uint      `json:"album_id" gorm:"index;not null"`
	Filename  string    `json:"filename" gorm:"not null"`
	FileURL   string    `json:"file_url" gorm:"not null"`
	ImageHash HashIcon  `json:"-" gorm:"type:text"`
	FileSize  int64     `json:"file_size"`
	CreatedAt time.Time `json:"created_at"`
}
