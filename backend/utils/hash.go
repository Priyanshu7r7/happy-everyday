package utils

import (
	"bytes"
	_ "golang.org/x/image/webp"
	"image"
	_ "image/jpeg"
	_ "image/png"

	"github.com/vitali-fedulov/images4"
)

func ComputeImageHash(fileData []byte) (images4.IconT, error) {
	img, _, err := image.Decode(bytes.NewReader(fileData))
	if err != nil {
		return images4.IconT{}, err
	}

	icon := images4.Icon(img)
	return icon, nil
}
func CompareHashes(icon1, icon2 images4.IconT) bool {
	return images4.Similar(icon1, icon2)
}
