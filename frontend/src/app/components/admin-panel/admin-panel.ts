import { Component, OnInit, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Album, MediaFile } from '../../services/api';
import { AuthService } from '../../services/auth';
import { ModalComponent } from '../modal/modal.component';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent],
  templateUrl: './admin-panel.html',
  styleUrls: ['./admin-panel.css']
})
export class AdminPanelComponent implements OnInit {
  @ViewChild('singleFileInput') singleFileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('folderInput') folderInput!: ElementRef<HTMLInputElement>;
  @ViewChild('mainCatFolderInput') mainCatFolderInput!: ElementRef<HTMLInputElement>;

  isUploading = signal(false);
  uploadProgress = signal('');
  currentUploadAlbumId = signal<number | null>(null);
  currentUploadMainCatId = signal<number | null>(null);

  activeTab = signal<'categories' | 'images'>('categories');

  selectedCategory = signal<Album | null>(null);
  selectedSubcategory = signal<Album | null>(null);
  
  newCategoryName = signal('');
  newSubcategoryName = signal('');
  
  editingAlbumId = signal<number | null>(null);
  editName = signal('');
  editingMediaId = signal<number | null>(null);
  editMediaName = signal('');
  subFiles = signal<MediaFile[]>([]);
  searchQuery = signal('');
  mediaSortBy = signal<'name' | 'date' | 'size'>('date');
  mediaSortOrder = signal<'asc' | 'desc'>('desc');

  filteredSubFiles = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    let files = [...this.subFiles()];
    
    if (query) {
      files = files.filter(f => f.filename.toLowerCase().includes(query));
    }
    
    const sortBy = this.mediaSortBy();
    const sortOrder = this.mediaSortOrder();
    
    files.sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') {
        comp = a.filename.localeCompare(b.filename);
      } else if (sortBy === 'size') {
        comp = (a.file_size || 0) - (b.file_size || 0);
      } else if (sortBy === 'date') {
        comp = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      return sortOrder === 'asc' ? comp : -comp;
    });
    
    return files;
  });
  selectedFileIds = signal<Set<number>>(new Set());
  filterMainCategoryId = signal<number | null>(null);
  filterSubcategoryId = signal<number | null>(null);
  
  categorySortBy = signal<'name' | 'date' | 'size'>('date');
  categorySortOrder = signal<'asc' | 'desc'>('desc');
  subcategorySortBy = signal<'name' | 'date' | 'size'>('date');
  subcategorySortOrder = signal<'asc' | 'desc'>('desc');

  mainCategories = computed(() => {
    let cats = this.api.albums().filter(a => a.parent_id === null);
    const sortBy = this.categorySortBy();
    const sortOrder = this.categorySortOrder();
    cats.sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') comp = a.name.localeCompare(b.name);
      else if (sortBy === 'size') comp = (a.total_size || 0) - (b.total_size || 0);
      else if (sortBy === 'date') comp = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      return sortOrder === 'asc' ? comp : -comp;
    });
    return cats;
  });
  
  subcategories = computed(() => {
    const parent = this.selectedCategory();
    if (!parent) return [];
    let subs = this.api.albums().filter(a => a.parent_id == parent.id);
    const sortBy = this.subcategorySortBy();
    const sortOrder = this.subcategorySortOrder();
    subs.sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') comp = a.name.localeCompare(b.name);
      else if (sortBy === 'size') comp = (a.total_size || 0) - (b.total_size || 0);
      else if (sortBy === 'date') comp = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      return sortOrder === 'asc' ? comp : -comp;
    });
    return subs;
  });
  
  filterSubcategoriesList = computed(() => {
    const parentId = this.filterMainCategoryId();
    if (!parentId) return [];
    return this.api.albums().filter(a => a.parent_id == parentId);
  });

  constructor(public api: ApiService, private auth: AuthService, public modal: ModalService) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.api.fetchAlbums().subscribe();
  }

  onCategorySortByChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as 'name' | 'date' | 'size';
    this.categorySortBy.set(value);
  }

  toggleCategorySortOrder() {
    this.categorySortOrder.set(this.categorySortOrder() === 'asc' ? 'desc' : 'asc');
  }

  onSubcategorySortByChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as 'name' | 'date' | 'size';
    this.subcategorySortBy.set(value);
  }

  toggleSubcategorySortOrder() {
    this.subcategorySortOrder.set(this.subcategorySortOrder() === 'asc' ? 'desc' : 'asc');
  }

  onMediaSortByChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as 'name' | 'date' | 'size';
    this.mediaSortBy.set(value);
  }

  toggleMediaSortOrder() {
    this.mediaSortOrder.set(this.mediaSortOrder() === 'asc' ? 'desc' : 'asc');
  }

  logout() {
    this.auth.logout();
  }

  setTab(tab: 'categories' | 'images') {
    this.activeTab.set(tab);
    this.selectedFileIds.set(new Set());
    this.subFiles.set([]);
    this.filterSubcategoryId.set(null);
  }

  selectCategory(cat: Album) {
    this.selectedCategory.set(cat);
    this.selectedSubcategory.set(null);
    this.subFiles.set([]);
    this.selectedFileIds.set(new Set());
    this.cancelEdit();
  }

  selectSubcategory(sub: Album) {
    this.selectedSubcategory.set(sub);
    this.selectedFileIds.set(new Set());
    this.cancelEdit();
    this.fetchFiles(sub.id);
  }

  fetchFiles(albumId: number) {
    this.api.getFiles(albumId).subscribe(files => {
      this.subFiles.set(files);
      const newSet = new Set(this.selectedFileIds());
      for (const id of newSet) {
        if (!files.find(f => f.id === id)) {
          newSet.delete(id);
        }
      }
      this.selectedFileIds.set(newSet);
    });
  }

  onFilterMainCategoryChange(event: Event) {
    const val = (event.target as HTMLSelectElement).value;
    const id = val ? parseInt(val, 10) : null;
    this.filterMainCategoryId.set(id);
    this.filterSubcategoryId.set(null);
    this.selectedFileIds.set(new Set());
    if (id) {
      this.fetchFiles(id);
    } else {
      this.subFiles.set([]);
    }
  }

  onFilterSubcategoryChange(event: Event) {
    const val = (event.target as HTMLSelectElement).value;
    const id = val ? parseInt(val, 10) : null;
    this.filterSubcategoryId.set(id);
    this.selectedFileIds.set(new Set());
    if (id) {
      this.fetchFiles(id);
    } else if (this.filterMainCategoryId()) {
      this.fetchFiles(this.filterMainCategoryId()!);
    } else {
      this.subFiles.set([]);
    }
  }

  toggleFileSelection(fileId: number) {
    const newSet = new Set(this.selectedFileIds());
    if (newSet.has(fileId)) {
      newSet.delete(fileId);
    } else {
      newSet.add(fileId);
    }
    this.selectedFileIds.set(newSet);
  }

  selectAllFiles(event: any) {
    if (event.target.checked) {
      const allIds = this.subFiles().map(f => f.id);
      this.selectedFileIds.set(new Set(allIds));
    } else {
      this.selectedFileIds.set(new Set());
    }
  }

  async deleteSingleFile(file: MediaFile) {
    const confirmed = await this.modal.confirm('Delete File', `Are you sure you want to permanently delete '${file.filename}'?`, 'danger');
    if (confirmed) {
      this.api.deleteMedia(file.id).subscribe({
        next: () => {
          let currentId: number | null | undefined = undefined;
          if (this.activeTab() === 'images') {
            currentId = this.filterSubcategoryId() || this.filterMainCategoryId();
          } else {
            currentId = this.selectedSubcategory()?.id || this.selectedCategory()?.id;
          }
          if (currentId) this.fetchFiles(currentId);
          this.modal.showNotification('File Deleted', `Successfully deleted '${file.filename}'.`, 'success');
        },
        error: (err) => this.modal.showNotification('Delete Failed', 'Failed to delete file: ' + (err.error?.error || err.message), 'error')
      });
    }
  }

  startEditMedia(file: MediaFile) {
    this.editingMediaId.set(file.id);
    this.editMediaName.set(file.filename);
  }

  cancelEditMedia() {
    this.editingMediaId.set(null);
    this.editMediaName.set('');
  }

  saveEditMedia(file: MediaFile) {
    const newName = this.editMediaName().trim();
    if (!newName || newName === file.filename) {
      this.cancelEditMedia();
      return;
    }
    
    this.api.updateMediaName(file.id, newName).subscribe({
      next: (updatedFile) => {
        const currentFiles = this.subFiles();
        const index = currentFiles.findIndex(f => f.id === file.id);
        if (index !== -1) {
          currentFiles[index] = updatedFile;
          this.subFiles.set([...currentFiles]);
        }
        this.cancelEditMedia();
        this.modal.showNotification('Name Updated', `Successfully updated file name to '${newName}'.`, 'success');
      },
      error: (err) => {
        console.error('Failed to update media name', err);
        this.modal.showNotification('Update Failed', 'Failed to update image name', 'error');
      }
    });
  }

  async bulkDeleteSelected() {
    const ids = Array.from(this.selectedFileIds());
    if (ids.length === 0) return;
    
    const confirmed = await this.modal.confirm('Bulk Delete', `Are you sure you want to permanently delete ${ids.length} selected file(s)?`, 'danger');
    if (confirmed) {
      this.api.bulkDeleteMedia(ids).subscribe({
        next: () => {
          this.selectedFileIds.set(new Set());
          let currentId: number | null | undefined = undefined;
          if (this.activeTab() === 'images') {
            currentId = this.filterSubcategoryId() || this.filterMainCategoryId();
          } else {
            currentId = this.selectedSubcategory()?.id || this.selectedCategory()?.id;
          }
          if (currentId) this.fetchFiles(currentId);
          this.modal.showNotification('Files Deleted', `Successfully deleted ${ids.length} files.`, 'success');
        },
        error: (err) => this.modal.showNotification('Delete Failed', 'Failed to delete files: ' + (err.error?.error || err.message), 'error')
      });
    }
  }

  addCategory() {
    if (!this.newCategoryName().trim()) return;
    this.api.createAlbum(this.newCategoryName(), null).subscribe({
      next: () => {
        const name = this.newCategoryName();
        this.newCategoryName.set('');
        this.loadData();
        this.modal.showNotification('Category Created', `Main category '${name}' created successfully!`, 'success');
      },
      error: (err) => {
        this.modal.showNotification('Creation Failed', 'Failed to create category: ' + (err.error?.error || err.message), 'error');
      }
    });
  }

  addSubcategory() {
    const parent = this.selectedCategory();
    if (!parent || !this.newSubcategoryName().trim()) return;
    
    this.api.createAlbum(this.newSubcategoryName(), parent.id).subscribe({
      next: () => {
        const name = this.newSubcategoryName();
        this.newSubcategoryName.set('');
        this.loadData();
        this.modal.showNotification('Subcategory Created', `Subcategory '${name}' created successfully!`, 'success');
      },
      error: (err) => {
        this.modal.showNotification('Creation Failed', 'Failed to create subcategory: ' + (err.error?.error || err.message), 'error');
      }
    });
  }

  startEdit(album: Album) {
    this.editingAlbumId.set(album.id);
    this.editName.set(album.name);
  }

  cancelEdit() {
    this.editingAlbumId.set(null);
    this.editName.set('');
  }

  saveEdit(album: Album) {
    if (!this.editName().trim() || this.editName() === album.name) {
      this.cancelEdit();
      return;
    }
    
    this.api.updateAlbum(album.id, this.editName()).subscribe({
      next: () => {
        const name = this.editName();
        this.cancelEdit();
        this.loadData();
        this.modal.showNotification('Category Updated', `Successfully updated name to '${name}'.`, 'success');
      },
      error: (err) => {
        this.modal.showNotification('Update Failed', 'Failed to update: ' + (err.error?.error || err.message), 'error');
      }
    });
  }

  async deleteAlbum(album: Album) {
    const confirmed = await this.modal.confirm('Delete Category', `Are you sure you want to delete '${album.name}'? This will delete all subcategories and files inside it permanently.`, 'danger');
    if (confirmed) {
      this.api.deleteAlbum(album.id).subscribe({
        next: () => {
          if (this.selectedCategory()?.id === album.id) {
            this.selectedCategory.set(null);
          }
          this.api.albums.set(this.api.albums().filter(a => a.id !== album.id && a.parent_id !== album.id));
          this.loadData();
          this.modal.showNotification('Category Deleted', `Successfully deleted '${album.name}'.`, 'success');
        },
        error: (err) => {
          this.modal.showNotification('Delete Failed', 'Failed to delete: ' + (err.error?.error || err.message), 'error');
        }
      });
    }
  }

  triggerSingleUpload(albumId: number) {
    this.currentUploadAlbumId.set(albumId);
    this.singleFileInput.nativeElement.click();
  }

  triggerFolderUpload(albumId: number) {
    this.currentUploadAlbumId.set(albumId);
    this.folderInput.nativeElement.click();
  }

  triggerMainCatFolderUpload(catId: number) {
    this.currentUploadMainCatId.set(catId);
    this.mainCatFolderInput.nativeElement.click();
  }

  async onMainCatFolderSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const mainCatId = this.currentUploadMainCatId();
    if (!mainCatId) return;

    const files = Array.from(input.files);
    input.value = '';
    const firstPath = files[0].webkitRelativePath || '';
    const parts = firstPath.split('/');
    if (parts.length < 2) {
      this.modal.showNotification('Upload Error', 'Could not detect folder structure. Are you sure you uploaded a folder?', 'error');
      return;
    }
    const folderName = parts[0];

    this.isUploading.set(true);
    this.uploadProgress.set(`Creating subcategory '${folderName}'...`);
    const currentSubs = this.api.albums().filter(a => a.parent_id === mainCatId);
    let targetSubId = currentSubs.find(s => s.name === folderName)?.id;

    if (!targetSubId) {
      try {
        const newSub: Album = await new Promise((resolve, reject) => {
          this.api.createAlbum(folderName, mainCatId).subscribe({
            next: resolve,
            error: reject
          });
        });
        targetSubId = newSub.id;
        this.api.fetchAlbums().subscribe();
      } catch (err: any) {
        console.error('Failed to create subcategory', err);
        this.modal.showNotification('Creation Failed', 'Failed to create subcategory: ' + folderName, 'error');
        this.isUploading.set(false);
        this.uploadProgress.set('');
        return;
      }
    }
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      this.uploadProgress.set(`Uploading ${i + 1} of ${files.length} to '${folderName}'...`);
      try {
        await new Promise((resolve, reject) => {
          this.api.uploadFile(targetSubId!, files[i]).subscribe({
            next: resolve,
            error: reject
          });
        });
        successCount++;
      } catch (err) {
        failCount++;
        console.error('Failed to upload file', files[i].name, err);
      }
    }

    this.isUploading.set(false);
    this.uploadProgress.set('');
    this.currentUploadMainCatId.set(null);

    const msg = `Upload complete. Success: ${successCount}` + (failCount > 0 ? `, Failed: ${failCount}` : '');
    this.modal.showNotification('Upload Complete', msg, failCount > 0 ? 'info' : 'success');
    this.loadData();
  }

  async onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const albumId = this.currentUploadAlbumId();
    if (!albumId) return;

    const files = Array.from(input.files);
    input.value = '';

    this.isUploading.set(true);
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      this.uploadProgress.set(`Uploading ${i + 1} of ${files.length}...`);
      try {
        await new Promise((resolve, reject) => {
          this.api.uploadFile(albumId, files[i]).subscribe({
            next: resolve,
            error: reject
          });
        });
        successCount++;
      } catch (err) {
        failCount++;
        console.error('Failed to upload file', files[i].name, err);
      }
    }

    this.isUploading.set(false);
    this.uploadProgress.set('');
    this.currentUploadAlbumId.set(null);

    const msg = `Upload complete. Success: ${successCount}` + (failCount > 0 ? `, Failed: ${failCount}` : '');
    this.modal.showNotification('Upload Complete', msg, failCount > 0 ? 'info' : 'success');
    this.loadData();
  }
}
