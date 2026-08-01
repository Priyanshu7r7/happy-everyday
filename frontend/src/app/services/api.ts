import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';

export interface Album {
  id: number;
  name: string;
  parent_id: number | null;
  file_count: number;
  cover_url: string;
  created_at: string;
  total_size: number;
}

export interface MediaFile {
  id: number;
  album_id: number;
  filename: string;
  file_url: string;
  file_size: number;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = window.location.hostname === 'localhost' ? 'http://localhost:8082/api' : '/api';
  
  public albums = signal<Album[]>([]);
  public searchResults = signal<any[] | null>(null);

  constructor(private http: HttpClient) {}

  public getMediaUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const baseUrl = this.apiUrl.replace('/api', '');
    return `${baseUrl}${path.startsWith('/') ? path : '/' + path}`;
  }

  fetchAlbums() {
    return this.http.get<Album[]>(`${this.apiUrl}/albums?cb=${Date.now()}`).pipe(
      tap(data => this.albums.set(data))
    );
  }

  createAlbum(name: string, parentId: number | null = null) {
    return this.http.post<Album>(`${this.apiUrl}/albums`, { name, parent_id: parentId });
  }

  updateAlbum(id: number, name: string) {
    return this.http.put<Album>(`${this.apiUrl}/albums/${id}`, { name });
  }

  deleteAlbum(id: number) {
    return this.http.delete(`${this.apiUrl}/albums/${id}`);
  }

  uploadFile(albumId: number, file: File) {
    const formData = new FormData();
    formData.append('album_id', albumId.toString());
    formData.append('file', file);
    return this.http.post(`${this.apiUrl}/upload`, formData);
  }

  getFiles(albumId: number) {
    return this.http.get<MediaFile[]>(`${this.apiUrl}/albums/${albumId}/files`);
  }

  deleteMedia(id: number) {
    return this.http.delete(`${this.apiUrl}/media/${id}`);
  }

  updateMediaName(id: number, filename: string) {
    return this.http.put<MediaFile>(`${this.apiUrl}/media/${id}`, { filename });
  }

  bulkDeleteMedia(ids: number[]) {
    return this.http.post(`${this.apiUrl}/media/bulk-delete`, { ids });
  }

  searchByImage(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any[]>(`${this.apiUrl}/search/image`, formData);
  }
}
