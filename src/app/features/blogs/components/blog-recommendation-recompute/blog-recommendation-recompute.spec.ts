import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';

import { BASE_URL } from '../../../../configs/app-config';
import { apiErrorInterceptor } from '../../../../interceptors/api-error-interceptor';
import type { RecommendationRecomputeResponse } from '../../models/recommendation-recompute-response';
import { BlogRecommendationRecompute } from './blog-recommendation-recompute';

describe('BlogRecommendationRecompute', () => {
  let fixture: ComponentFixture<BlogRecommendationRecompute>;
  let httpTesting: HttpTestingController;
  let messageService: MessageService;
  let confirmationService: ConfirmationService;

  const endpoint = `${BASE_URL}/api/blogs/recommendations/recompute`;
  const response: RecommendationRecomputeResponse = {
    algorithmVersion: 'v1',
    processedBlogCount: 12,
    blogsWithRecommendations: 10,
    blogsWithFewerThanThree: 2,
    durationMillis: 250,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlogRecommendationRecompute],
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        MessageService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BlogRecommendationRecompute);
    httpTesting = TestBed.inject(HttpTestingController);
    messageService = TestBed.inject(MessageService);
    confirmationService = fixture.debugElement.injector.get(ConfirmationService);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should confirm before calling the endpoint and replace the pending toast on success', () => {
    const confirmationSpy = vi.spyOn(confirmationService, 'confirm');
    const addToastSpy = vi.spyOn(messageService, 'add');
    const clearToastSpy = vi.spyOn(messageService, 'clear');

    fixture.componentInstance['confirmRecompute']();

    expect(confirmationSpy).toHaveBeenCalledOnce();
    const confirmation = confirmationSpy.mock.calls[0][0];
    expect(confirmation.acceptLabel).toBe('Yes');
    expect(confirmation.rejectLabel).toBe('No');
    httpTesting.expectNone(endpoint);

    confirmation.accept?.();

    const request = httpTesting.expectOne(endpoint);
    expect(request.request.method).toBe('POST');
    expect(fixture.componentInstance['recomputing']()).toBe(true);
    expect(addToastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'blog-recommendation-recompute',
        severity: 'info',
        sticky: true,
      }),
    );

    request.flush(response);

    expect(fixture.componentInstance['recomputing']()).toBe(false);
    expect(clearToastSpy).toHaveBeenCalledWith('blog-recommendation-recompute');
    expect(addToastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'blog-recommendation-recompute',
        severity: 'success',
        detail: 'Processed 12 blogs; 10 have recommendations. Duration: 250 ms.',
        sticky: true,
      }),
    );
  });

  it('should clear the pending toast and reset the button on failure', () => {
    const confirmationSpy = vi.spyOn(confirmationService, 'confirm');
    const addToastSpy = vi.spyOn(messageService, 'add');
    const clearToastSpy = vi.spyOn(messageService, 'clear');

    fixture.componentInstance['confirmRecompute']();
    confirmationSpy.mock.calls[0][0].accept?.();

    const request = httpTesting.expectOne(endpoint);
    request.flush({ message: 'Recompute failed' }, { status: 500, statusText: 'Server Error' });

    expect(fixture.componentInstance['recomputing']()).toBe(false);
    expect(clearToastSpy).toHaveBeenCalledWith('blog-recommendation-recompute');
    expect(addToastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: 'Recompute failed',
      }),
    );
  });
});
