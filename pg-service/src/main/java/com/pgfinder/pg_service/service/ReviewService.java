package com.pgfinder.pg_service.service;

import com.pgfinder.pg_service.entity.PG;
import com.pgfinder.pg_service.entity.Review;
import com.pgfinder.pg_service.repository.PGRepository;
import com.pgfinder.pg_service.repository.ReviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final PGRepository pgRepository;

    public ReviewService(ReviewRepository reviewRepository, PGRepository pgRepository) {
        this.reviewRepository = reviewRepository;
        this.pgRepository = pgRepository;
    }

    // Get all reviews for a PG, newest first
    public List<Review> getReviewsForPg(Long pgId) {
        return reviewRepository.findByPgIdOrderByCreatedAtDesc(pgId);
    }

    // Add or update the logged-in user's review for a PG (one review per user per PG)
    public Review addOrUpdateReview(Long pgId, Review review, String reviewerEmail) {

        PG pg = pgRepository.findById(pgId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PG not found"));

        if (review.getRating() == null || review.getRating() < 1 || review.getRating() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }

        if (review.getComment() == null || review.getComment().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Review comment is required");
        }

        Review existing = reviewRepository
                .findByPgIdAndReviewerEmail(pgId, reviewerEmail)
                .orElseGet(Review::new);

        existing.setPgId(pg.getId());
        existing.setReviewerEmail(reviewerEmail);
        existing.setReviewerName(review.getReviewerName());
        existing.setRating(review.getRating());
        existing.setComment(review.getComment().trim());
        existing.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(existing);
    }

    // Delete the logged-in user's own review
    public void deleteOwnReview(Long reviewId, String reviewerEmail) {

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));

        if (!reviewerEmail.equalsIgnoreCase(review.getReviewerEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own review");
        }

        reviewRepository.deleteById(reviewId);
    }
}
