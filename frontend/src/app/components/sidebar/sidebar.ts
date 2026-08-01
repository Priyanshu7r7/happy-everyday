import { Component, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { AuthService } from '../../services/auth';
import { LayoutService } from '../../services/layout.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.css']
})
export class SidebarComponent implements OnInit {
  mainCategories = computed(() => this.api.albums().filter(a => a.parent_id === null));
  
  constructor(private api: ApiService, public auth: AuthService, public layout: LayoutService) {}

  ngOnInit() {
    this.api.fetchAlbums().subscribe();
  }

  getSubcategories(parentId: number) {
    return this.api.albums().filter(a => a.parent_id === parentId);
  }

  clearSearch() {
    this.api.searchResults.set(null);
  }
}
