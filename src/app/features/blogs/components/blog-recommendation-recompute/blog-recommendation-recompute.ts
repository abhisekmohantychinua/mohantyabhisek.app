import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';

import type { RecommendationRecomputeResponse } from '../../models/recommendation-recompute-response';
import { BlogService } from '../../services/blog-service';

const TOAST_KEY = 'blog-recommendation-recompute';

@Component({
  selector: 'app-blog-recommendation-recompute',
  imports: [ButtonModule, ConfirmDialogModule, ToastModule],
  providers: [ConfirmationService],
  templateUrl: './blog-recommendation-recompute.html',
  styleUrl: './blog-recommendation-recompute.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogRecommendationRecompute {
  private readonly blogService = inject(BlogService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  protected readonly recomputing = signal(false);

  protected confirmRecompute(): void {
    if (this.recomputing()) {
      return;
    }

    this.confirmationService.confirm({
      header: 'Recompute Blog Recommendations',
      message: 'Are you sure you want to recompute read-more recommendations for published blogs?',
      icon: 'pi pi-sitemap',
      acceptLabel: 'Yes',
      rejectLabel: 'No',
      accept: () => this.recompute(),
    });
  }

  private recompute(): void {
    this.recomputing.set(true);
    this.messageService.add({
      key: TOAST_KEY,
      severity: 'info',
      summary: 'Recomputing recommendations',
      detail: 'Please wait while recommendations are recomputed.',
      sticky: true,
    });

    this.blogService.recomputeRecommendations().subscribe({
      next: (result) => {
        this.recomputing.set(false);
        this.messageService.clear(TOAST_KEY);
        this.messageService.add({
          key: TOAST_KEY,
          severity: 'success',
          summary: 'Recommendations recomputed',
          detail: this.getSuccessDetail(result),
          sticky: true,
        });
      },
      error: () => {
        this.recomputing.set(false);
        this.messageService.clear(TOAST_KEY);
      },
    });
  }

  private getSuccessDetail(result: RecommendationRecomputeResponse): string {
    return `Processed ${result.processedBlogCount} blogs; ${result.blogsWithRecommendations} have recommendations. Duration: ${result.durationMillis} ms.`;
  }
}
