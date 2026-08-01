import { Component, inject, ElementRef, HostListener, computed } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LayoutService } from '../../services/layout.service';
import { ApiService, Album } from '../../services/api';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class HeaderComponent {
  layout = inject(LayoutService);
  elementRef = inject(ElementRef);
  document = inject(DOCUMENT);
  api = inject(ApiService);
  router = inject(Router);

  searchQuery = '';
  showSuggestions = false;
  isSearchingImage = false;

  get isAdminRoute(): boolean {
    return this.router.url.includes('/admin');
  }

  filteredSuggestions = computed(() => {
    const query = this.searchQuery.toLowerCase().trim();
    const allAlbums = this.api.albums();
    
    if (!query) {
      return allAlbums.slice(0, 5);
    }
    
    return allAlbums.filter(album => album.name.toLowerCase().includes(query)).slice(0, 8);
  });

  onSearchFocus() {
    this.showSuggestions = true;
  }

  selectSuggestion(album: Album) {
    this.searchQuery = '';
    this.showSuggestions = false;
    this.router.navigate(['/album', album.id]);
  }

  onImageSearch(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    this.isSearchingImage = true;
    this.api.searchByImage(file).subscribe({
      next: (results) => {
        this.isSearchingImage = false;
        event.target.value = '';
        
        if (results && results.length > 0) {
          this.api.searchResults.set(results);
          this.router.navigate(['/']);
        } else {
          alert('No visually similar images found in the catalogue.');
        }
      },
      error: (err) => {
        this.isSearchingImage = false;
        event.target.value = '';
        console.error('Image search failed:', err);
        alert('Failed to search image.');
      }
    });
  }

  get qrCodeUrl(): string {
    const currentUrl = encodeURIComponent(this.currentUrl);
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${currentUrl}`;
  }

  get currentUrl(): string {
    let url = this.document.location.href;
    if (url.includes('/admin') || url.includes('/login')) {
      return this.document.location.origin + '/';
    }
    return url;
  }

  copied = false;

  copyUrl() {
    navigator.clipboard.writeText(this.currentUrl).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    this.layout.isLayoutMenuOpen.set(false);
    this.layout.isSortMenuOpen.set(false);
    this.showQrMenu = false;
    this.showSuggestions = false;
  }

  toggleLayoutMenu(event: Event) {
    event.stopPropagation();
    this.layout.toggleLayoutMenu();
    this.showQrMenu = false;
    if (this.layout.isLayoutMenuOpen()) {
      this.layout.isSortMenuOpen.set(false);
    }
  }

  toggleSortMenu(event: Event) {
    event.stopPropagation();
    this.layout.toggleSortMenu();
    this.showQrMenu = false;
    if (this.layout.isSortMenuOpen()) {
      this.layout.isLayoutMenuOpen.set(false);
    }
  }

  showQrMenu = false;
  
  toggleQrMenu(event: Event) {
    event.stopPropagation();
    this.showQrMenu = !this.showQrMenu;
    if (this.showQrMenu) {
      this.layout.isLayoutMenuOpen.set(false);
      this.layout.isSortMenuOpen.set(false);
    }
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }
}
