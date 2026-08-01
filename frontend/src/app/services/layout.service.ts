import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  isSidebarOpen = signal(false);
  isLayoutMenuOpen = signal(false);
  viewMode = signal<'list' | 'blocks' | 'grid' | 'rows' | 'columns'>('columns');
  size = signal(50);
  space = signal(50);
  showFileName = signal(true);
  isSortMenuOpen = signal(false);
  sortBy = signal<'name' | 'kind' | 'size' | 'date'>('name');
  sortDirection = signal<'asc' | 'desc'>('asc');

  toggleSidebar() {
    this.isSidebarOpen.set(!this.isSidebarOpen());
  }

  toggleLayoutMenu() {
    this.isLayoutMenuOpen.set(!this.isLayoutMenuOpen());
    this.isSortMenuOpen.set(false);
  }

  toggleSortMenu() {
    this.isSortMenuOpen.set(!this.isSortMenuOpen());
    this.isLayoutMenuOpen.set(false);
  }

  setViewMode(mode: 'list' | 'blocks' | 'grid' | 'rows' | 'columns') {
    this.viewMode.set(mode);
  }

  setSort(field: 'name' | 'kind' | 'size' | 'date') {
    if (this.sortBy() === field) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortBy.set(field);
      this.sortDirection.set('asc');
    }
  }
  isDarkMode = signal(false);

  toggleTheme() {
    this.isDarkMode.set(!this.isDarkMode());
    if (this.isDarkMode()) {
      document.body.classList.add('dark-theme');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('theme', 'light');
    }
  }

  constructor() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      this.isDarkMode.set(true);
      document.body.classList.add('dark-theme');
    }
  }
}
