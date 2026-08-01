import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.css']
})
export class ModalComponent {
  constructor(public modalService: ModalService) {}

  onOverlayClick() {
    this.modalService.closeModal(false);
  }

  onActionClick(result: boolean) {
    this.modalService.closeModal(result);
  }
}
