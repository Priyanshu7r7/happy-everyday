package models

import "time"

type Album struct {
	ID        uint        `json:"id" gorm:"primaryKey"`
	Name      string      `json:"name" gorm:"not null"`
	ParentID  *uint       `json:"parent_id"`
	CreatedAt time.Time   `json:"created_at"`
	UpdatedAt time.Time   `json:"updated_at"`
	Files     []MediaFile `json:"files" gorm:"foreignKey:AlbumID;constraint:OnDelete:CASCADE;"`
}
