import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService, MediaFile, Album } from '../../services/api';
import { LayoutService } from '../../services/layout.service';

@Component({
  selector: 'app-album-grid',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './album-grid.html',
  styleUrls: ['./album-grid.css']
})
export class AlbumGridComponent implements OnInit {
  api = inject(ApiService);
  layout = inject(LayoutService);
  route = inject(ActivatedRoute);

  currentAlbumId = signal<number | null>(null);
  currentFiles = signal<MediaFile[]>([]);
  selectedImage = signal<string | null>(null);

  openImage(url: string) {
    this.selectedImage.set(url);
  }

  closeImage() {
    this.selectedImage.set(null);
  }
  displayedAlbums = computed(() => {
    if (this.api.searchResults()) return [];
    
    const parentId = this.currentAlbumId();
    let albums = [...this.api.albums().filter(a => a.parent_id === parentId)];
    
    const sortBy = this.layout.sortBy();
    const asc = this.layout.sortDirection() === 'asc';
    const modifier = asc ? 1 : -1;

    albums.sort((a, b) => {
      if (sortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '') * modifier;
      } else if (sortBy === 'size') {
        const countA = this.getAlbumFileCount(a);
        const countB = this.getAlbumFileCount(b);
        if (countA !== countB) {
          return (countA - countB) * modifier;
        }
        return (a.name || '').localeCompare(b.name || '') * modifier;
      } else if (sortBy === 'date') {
        return (a.id - b.id) * modifier;
      } else if (sortBy === 'kind') {
        return (a.name || '').localeCompare(b.name || '') * modifier;
      }
      return 0;
    });

    return albums;
  });
  totalFiles = computed(() => {
    const searchResults = this.api.searchResults();
    if (searchResults) return searchResults.length;
    
    const albumCount = this.displayedAlbums().reduce((sum, album) => sum + this.getAlbumFileCount(album), 0);
    const fileCount = this.currentFiles().length;
    return albumCount + fileCount;
  });
  displayedFiles = computed(() => {
    const searchResults = this.api.searchResults();
    let files = searchResults ? searchResults.map(res => res.media_file) : [...this.currentFiles()];
    
    const sortBy = this.layout.sortBy();
    const asc = this.layout.sortDirection() === 'asc';
    const modifier = asc ? 1 : -1;

    files.sort((a, b) => {
      if (sortBy === 'name') {
        return (a.filename || '').localeCompare(b.filename || '') * modifier;
      } else if (sortBy === 'size') {
        return ((a.file_size || 0) - (b.file_size || 0)) * modifier;
      } else if (sortBy === 'date') {
        return (a.id - b.id) * modifier;
      } else if (sortBy === 'kind') {
        const extA = (a.filename || '').split('.').pop()?.toLowerCase() || '';
        const extB = (b.filename || '').split('.').pop()?.toLowerCase() || '';
        const extCompare = extA.localeCompare(extB);
        if (extCompare !== 0) return extCompare * modifier;
        return (a.filename || '').localeCompare(b.filename || '') * modifier;
      }
      return 0;
    });

    return files;
  });
  getAlbumCover(album: Album): string {
    if (album.cover_url) {
      return this.api.getMediaUrl(album.cover_url);
    }
    const allAlbums = this.api.albums();
    const findCover = (parentId: number): string | null => {
      const subs = allAlbums.filter(a => a.parent_id === parentId);
      for (const sub of subs) {
        if (sub.cover_url) return sub.cover_url;
        const deepCover = findCover(sub.id);
        if (deepCover) return deepCover;
      }
      return null;
    };
    
    const deepCover = findCover(album.id);
    if (deepCover) {
      return this.api.getMediaUrl(deepCover);
    }

    return '';
  }
  getAlbumFileCount(album: Album): number {
    let count = album.file_count || 0;
    const allAlbums = this.api.albums();
    
    const countFiles = (parentId: number) => {
      const subs = allAlbums.filter(a => a.parent_id === parentId);
      for (const sub of subs) {
        count += (sub.file_count || 0);
        countFiles(sub.id);
      }
    };
    
    countFiles(album.id);
    return count;
  }
  breadcrumbs = computed(() => {
    if (this.api.searchResults()) {
      return [{ id: 0, name: 'Search Results', parent_id: null, file_count: 0, cover_url: '' } as Album];
    }
  
    const id = this.currentAlbumId();
    if (!id) return [];

    const allAlbums = this.api.albums();
    const path: Album[] = [];
    let currentId: number | null = id;
    while (currentId !== null) {
      const album = allAlbums.find(a => a.id === currentId);
      if (album) {
        path.unshift(album);
        currentId = album.parent_id;
      } else {
        currentId = null;
      }
    }

    return path;
  });

  ngOnInit() {
    this.api.fetchAlbums().subscribe();
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      this.api.searchResults.set(null);
      
      if (id) {
        const parsedId = parseInt(id, 10);
        this.currentAlbumId.set(parsedId);
        this.api.getFiles(parsedId).subscribe(files => {
          this.currentFiles.set(files);
        });
      } else {
        this.currentAlbumId.set(null);
        this.currentFiles.set([]);
      }
    });
  }
}
