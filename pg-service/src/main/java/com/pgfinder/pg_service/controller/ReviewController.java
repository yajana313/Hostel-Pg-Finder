package com.pgfinder.pg_service.controller;

import com.pgfinder.pg_service.entity.Review;
import com.pgfinder.pg_service.service.ReviewService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin(origins = "${app.frontend-url:http://localhost:5173}")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Get all reviews for a PG - public
    @GetMapping("/pg/{pgId}")
    public List<Review> getReviewsForPg(@PathVariable Long pgId) {
        return reviewService.getReviewsForPg(pgId);
    }

    // Add or update the logged-in user's review for a PG
    @PostMapping("/pg/{pgId}")
    public ResponseEntity<Review> addReview(
            @PathVariable Long pgId, @RequestBody Review review, Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }

        return ResponseEntity.ok(
                reviewService.addOrUpdateReview(pgId, review, authentication.getName()));
    }

    // Delete the logged-in user's own review
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteReview(@PathVariable Long id, Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }

        reviewService.deleteOwnReview(id, authentication.getName());
        return ResponseEntity.ok("Review deleted successfully");
    }
}
