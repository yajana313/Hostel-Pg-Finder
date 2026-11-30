import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  BedIcon,
  CloseIcon,
  HeartIcon,
  MapPinIcon,
  PhoneIcon,
  StarIcon,
  UtensilsIcon,
  WifiIcon,
} from "./icons";

import { roomImageFor } from "../constants/images";
import { useAuth } from "../context/useAuth";
import { addReview, deleteReview, getReviewsForPg } from "../api/client";


// ======================================================
// GOOGLE MAPS LINK
// Free "search" link — no API key, no billing involved.
// ======================================================

function mapUrlFor(pg) {

  if (pg.latitude != null && pg.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${pg.latitude},${pg.longitude}`;
  }

  const query = [pg.address, pg.city]
    .filter(Boolean)
    .join(", ") || pg.name || "Ahmedabad";

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}


const FAVORITES_KEY =
  "campusnest_favorites";


// ======================================================
// READ FAVORITES
// ======================================================

function readFavorites() {

  try {

    const raw =
      localStorage.getItem(
        FAVORITES_KEY
      );

    return raw
      ? JSON.parse(raw)
      : [];

  } catch {

    return [];

  }
}


// ======================================================
// AMENITY ICONS
// ======================================================

const AMENITY_ICONS = {

  wifi: WifiIcon,

  food: UtensilsIcon,

  mess: UtensilsIcon,

};


// ======================================================
// GET AMENITY ICON
// ======================================================

function amenityIcon(name) {

  const Icon =
    AMENITY_ICONS[
      name.toLowerCase()
    ];

  return Icon
    ? <Icon />
    : null;
}


// ======================================================
// GENDER TAG
// ======================================================

function genderTag(gender) {

  if (gender === "MALE") {

    return {
      label: "For Boys",
      className: "pg-tag-boys",
    };

  }

  if (gender === "FEMALE") {

    return {
      label: "For Girls",
      className: "pg-tag-girls",
    };

  }

  return null;
}


// ======================================================
// STAR RATING — READ-ONLY DISPLAY
// ======================================================

function StarRatingDisplay({ rating }) {

  const rounded = Math.round(rating || 0);

  return (
    <span className="star-rating-display">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          className={star <= rounded ? "star-filled" : "star-empty"}
        />
      ))}
    </span>
  );
}


// ======================================================
// STAR RATING — CLICKABLE INPUT
// ======================================================

function StarRatingInput({ value, onChange }) {

  return (
    <div className="star-rating-input">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-rating-btn ${
            star <= value ? "star-rating-btn-filled" : ""
          }`}
          onClick={() => onChange(star)}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
        >
          <StarIcon />
        </button>
      ))}
    </div>
  );
}


// ======================================================
// PG GRID
// ======================================================

function PgGrid({ pgs, loading }) {

  const { user } = useAuth();

  const [active, setActive] =
    useState(null);

  const [favorites, setFavorites] =
    useState(readFavorites);

  const [reviews, setReviews] =
    useState([]);

  const [reviewsLoading, setReviewsLoading] =
    useState(false);

  const [reviewForm, setReviewForm] =
    useState({ rating: 0, comment: "" });

  const [reviewError, setReviewError] =
    useState("");

  const [reviewSuccess, setReviewSuccess] =
    useState("");

  const [reviewSubmitting, setReviewSubmitting] =
    useState(false);

  const [deletingReviewId, setDeletingReviewId] =
    useState(null);


  // ====================================================
  // LOAD REVIEWS FOR THE ACTIVE PG
  // ====================================================

  useEffect(() => {

    let cancelled = false;

    async function load() {

      setReviewError("");
      setReviewSuccess("");

      if (!active) {
        setReviews([]);
        setReviewForm({ rating: 0, comment: "" });
        return;
      }

      setReviewsLoading(true);

      try {

        const data = await getReviewsForPg(active.id);
        if (cancelled) return;

        setReviews(data);

        const mine = user
          ? data.find(
              (review) =>
                review.reviewerEmail?.toLowerCase() ===
                user.email?.toLowerCase()
            )
          : null;

        setReviewForm(
          mine
            ? { rating: mine.rating, comment: mine.comment }
            : { rating: 0, comment: "" }
        );

      } catch {
        if (!cancelled) setReviews([]);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }

    }

    load();

    return () => {
      cancelled = true;
    };

  }, [active, user]);


  // ====================================================
  // SUBMIT REVIEW
  // ====================================================

  const handleReviewSubmit = async (event) => {

    event.preventDefault();

    if (!user) {
      setReviewError("Please login to write a review.");
      return;
    }

    if (!reviewForm.rating) {
      setReviewError("Please select a star rating.");
      return;
    }

    if (!reviewForm.comment.trim()) {
      setReviewError("Please write a few words about your experience.");
      return;
    }

    setReviewError("");
    setReviewSuccess("");
    setReviewSubmitting(true);

    try {

      const saved = await addReview(user.token, active.id, {
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
        reviewerName: user.name,
      });

      setReviews((current) => [
        saved,
        ...current.filter((review) => review.id !== saved.id),
      ]);

      setReviewSuccess("Thanks! Your review has been posted.");

    } catch (err) {
      setReviewError(err.message || "Unable to submit your review.");
    } finally {
      setReviewSubmitting(false);
    }

  };


  // ====================================================
  // DELETE OWN REVIEW
  // ====================================================

  const handleDeleteReview = async (reviewId) => {

    if (!user) return;

    setReviewError("");
    setDeletingReviewId(reviewId);

    try {

      await deleteReview(user.token, reviewId);

      setReviews((current) =>
        current.filter((review) => review.id !== reviewId)
      );

      setReviewForm({ rating: 0, comment: "" });

    } catch (err) {
      setReviewError(err.message || "Unable to delete this review.");
    } finally {
      setDeletingReviewId(null);
    }

  };


  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (sum, review) => sum + (review.rating || 0),
          0
        ) / reviews.length
      : null;


  // ====================================================
  // FAVORITE
  // ====================================================

  const toggleFavorite = (id) => {

    setFavorites((current) => {

      const next =
        current.includes(id)

          ? current.filter(
              (item) => item !== id
            )

          : [...current, id];

      try {

        localStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(next)
        );

      } catch {
        // Ignore localStorage errors
      }

      return next;

    });

  };


  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {

    return (

      <div className="nearby-panel nearby-loading">

        <div className="spinner"></div>

        <p>
          Loading PG listings...
        </p>

      </div>

    );

  }


  // ====================================================
  // EMPTY
  // ====================================================

  if (!pgs || pgs.length === 0) {

    return (

      <div className="nearby-panel nearby-empty">

        <div className="nearby-idle-icon">
          <BedIcon />
        </div>

        <h3>
          No PGs found
        </h3>

        <p>
          Try another college or
          change your filters.
        </p>

      </div>

    );

  }


  return (

    <>

      {/* =================================================
          PG GRID
      ================================================= */}

      <div className="pg-grid">

        {pgs.map((pg) => {

          const tag =
            genderTag(pg.gender);

          const amenityList =
            (pg.amenities || "")
              .split(",")
              .map(
                (item) => item.trim()
              )
              .filter(Boolean);

          const isFavorite =
            favorites.includes(pg.id);


          return (

            <div
              className="pg-card"
              key={pg.id}
            >

              {/* =================================================
                  IMAGE
              ================================================= */}

              <div className="pg-image">

                <img
                  src={roomImageFor(
                    pg.id ?? pg.name
                  )}
                  alt={
                    pg.name ||
                    "PG room"
                  }
                />


                {/* GENDER */}

                {tag && (

                  <span
                    className={`pg-tag ${tag.className}`}
                  >
                    {tag.label}
                  </span>

                )}


                {/* FAVORITE */}

                <button
                  type="button"
                  className={`pg-favorite ${
                    isFavorite
                      ? "pg-favorite-active"
                      : ""
                  }`}

                  onClick={() =>
                    toggleFavorite(
                      pg.id
                    )
                  }

                  aria-label={
                    isFavorite
                      ? "Remove from favorites"
                      : "Save to favorites"
                  }
                >

                  <HeartIcon
                    filled={isFavorite}
                  />

                </button>


                {/* DISTANCE */}

                {pg.distanceKm !== null &&
                  pg.distanceKm !== undefined && (

                    <span className="pg-distance-badge">

                      {pg.distanceKm.toFixed(1)}
                      {" "}km away

                    </span>

                  )}

              </div>


              {/* =================================================
                  CARD BODY
              ================================================= */}

              <div className="pg-card-body">

                <h3>
                  {pg.name ||
                    "CampusNest PG"}
                </h3>


                {/* LOCATION */}

                <p className="pg-location">

                  <MapPinIcon />

                  {pg.address ||
                    pg.city ||
                    "Location unavailable"}

                </p>


                {/* RENT */}

                <div className="pg-details">

                  <div>

                    <span>
                      Monthly Rent
                    </span>

                    <strong>
                      ₹{pg.rent ?? "N/A"}
                    </strong>

                  </div>

                </div>


                {/* AMENITIES */}

                {amenityList.length > 0 && (

                  <div className="pg-amenities">

                    {amenityList
                      .slice(0, 4)
                      .map((amenity) => (

                        <span
                          className="pg-amenity-chip"
                          key={amenity}
                        >

                          {amenityIcon(
                            amenity
                          )}

                          {amenity}

                        </span>

                      ))}


                    {amenityList.length > 4 && (

                      <span className="pg-amenity-chip pg-amenity-more">

                        +{amenityList.length - 4}

                      </span>

                    )}

                  </div>

                )}


                {/* DETAILS BUTTON */}

                <button
                  className="btn btn-outline btn-block"

                  onClick={() =>
                    setActive(pg)
                  }
                >

                  View Details

                </button>

              </div>

            </div>

          );

        })}

      </div>


      {/* =================================================
          DETAILS MODAL
      ================================================= */}

      {active && (

        <div
          className="modal-overlay"
          onClick={() =>
            setActive(null)
          }
        >

          <div
            className="modal-card"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* CLOSE */}

            <button
              className="modal-close"

              onClick={() =>
                setActive(null)
              }

              aria-label="Close"
            >

              <CloseIcon />

            </button>


            {/* IMAGE */}

            <img
              src={roomImageFor(
                active.id ??
                  active.name
              )}
              alt={active.name}
              className="modal-image"
            />


            {/* NAME */}

            <h3>
              {active.name ||
                "CampusNest PG"}
            </h3>


            {/* ADDRESS */}

            <a
              className="pg-location pg-location-link"
              href={mapUrlFor(active)}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in Google Maps"
            >

              <MapPinIcon />

              {active.address ||
                active.city ||
                "Location unavailable"}

            </a>


            {/* DETAILS */}

            <div className="pg-details">

              <div>

                <span>
                  Monthly Rent
                </span>

                <strong>
                  ₹{active.rent ??
                    "N/A"}
                </strong>

              </div>


              <div>

                <span>
                  Gender
                </span>

                <strong>
                  {active.gender ||
                    "Any"}
                </strong>

              </div>

            </div>


            {/* DISTANCE */}

            {active.distanceKm !==
              null &&
              active.distanceKm !==
                undefined && (

                <div className="modal-distance">

                  <MapPinIcon />

                  {active.distanceKm.toFixed(
                    1
                  )}{" "}
                  km from selected college

                </div>

              )}


            {/* DESCRIPTION */}

            {active.description && (

              <p className="modal-description">

                {active.description}

              </p>

            )}


            {/* AMENITIES */}

            {active.amenities && (

              <div className="pg-amenities">

                {active.amenities
                  .split(",")
                  .map(
                    (item) =>
                      item.trim()
                  )
                  .filter(Boolean)
                  .map((amenity) => (

                    <span
                      className="pg-amenity-chip"
                      key={amenity}
                    >

                      {amenityIcon(
                        amenity
                      )}

                      {amenity}

                    </span>

                  ))}

              </div>

            )}


            {/* =================================================
                REVIEWS
            ================================================= */}

            <div className="pg-reviews">

              <div className="pg-reviews-header">

                <h4>Reviews</h4>

                {averageRating !== null && (

                  <div className="pg-reviews-average">

                    <StarRatingDisplay rating={averageRating} />

                    <span>
                      {averageRating.toFixed(1)} ({reviews.length})
                    </span>

                  </div>

                )}

              </div>


              {reviewsLoading ? (

                <p className="pg-reviews-empty">
                  Loading reviews...
                </p>

              ) : reviews.length === 0 ? (

                <p className="pg-reviews-empty">
                  No reviews yet. Be the first to share your experience.
                </p>

              ) : (

                <div className="pg-reviews-list">

                  {reviews.map((review) => (

                    <div className="pg-review-item" key={review.id}>

                      <div className="pg-review-item-top">

                        <strong>
                          {review.reviewerName ||
                            review.reviewerEmail ||
                            "Resident"}
                        </strong>

                        <StarRatingDisplay rating={review.rating} />

                      </div>

                      <p>{review.comment}</p>

                      {user &&
                        user.email?.toLowerCase() ===
                          review.reviewerEmail?.toLowerCase() && (

                          <button
                            type="button"
                            className="pg-review-delete"
                            onClick={() =>
                              handleDeleteReview(review.id)
                            }
                            disabled={
                              deletingReviewId === review.id
                            }
                          >
                            {deletingReviewId === review.id
                              ? "Removing..."
                              : "Delete my review"}
                          </button>

                        )}

                    </div>

                  ))}

                </div>

              )}


              {/* ADD / EDIT REVIEW FORM */}

              {user ? (

                <form
                  className="pg-review-form"
                  onSubmit={handleReviewSubmit}
                >

                  <label>Your rating</label>

                  <StarRatingInput
                    value={reviewForm.rating}
                    onChange={(rating) =>
                      setReviewForm((current) => ({
                        ...current,
                        rating,
                      }))
                    }
                  />

                  <div className="field">

                    <textarea
                      rows={3}
                      placeholder="Share how your stay was — cleanliness, food, owner behaviour, safety..."
                      value={reviewForm.comment}
                      onChange={(event) =>
                        setReviewForm((current) => ({
                          ...current,
                          comment: event.target.value,
                        }))
                      }
                    />

                  </div>

                  {reviewError && (
                    <div className="alert alert-error">
                      {reviewError}
                    </div>
                  )}

                  {reviewSuccess && (
                    <div className="alert alert-success">
                      {reviewSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={reviewSubmitting}
                  >
                    {reviewSubmitting
                      ? "Submitting..."
                      : "Post Review"}
                  </button>

                </form>

              ) : (

                <p className="pg-reviews-login-hint">
                  <Link to="/login">Login</Link> to write a review.
                </p>

              )}

            </div>


            {/* CALL */}

            {active.phone && (

              <a
                className="btn btn-primary btn-block"
                href={`tel:${active.phone}`}
              >

                <PhoneIcon />

                Call {active.phone}

              </a>

            )}

          </div>

        </div>

      )}

    </>

  );

}

export default PgGrid;