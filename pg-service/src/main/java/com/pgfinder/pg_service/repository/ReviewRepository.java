package com.pgfinder.pg_service.repository;

import com.pgfinder.pg_service.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByPgIdOrderByCreatedAtDesc(Long pgId);
    Optional<Review> findByPgIdAndReviewerEmail(Long pgId, String reviewerEmail);
}
