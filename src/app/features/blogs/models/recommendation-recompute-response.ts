export interface RecommendationRecomputeResponse {
  algorithmVersion: string;
  processedBlogCount: number;
  blogsWithRecommendations: number;
  blogsWithFewerThanThree: number;
  durationMillis: number;
}
