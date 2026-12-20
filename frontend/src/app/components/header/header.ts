
import { Component } from '@angular/core';
import {
  LucideAngularModule,
  Bell,
  CircleUserRound
} from 'lucide-angular';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header {
  readonly bell = Bell;
  readonly user = CircleUserRound;
}
