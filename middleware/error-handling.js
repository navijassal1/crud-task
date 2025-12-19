// =============================================================
// Global Error Handling Middleware
// =============================================================

/**
 * Catches all errors thrown in routes or middlewares
 * Sends a standardized JSON response with error details
 *
 * @param {Error} err - The error object
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Next middleware function
 */

module.exports = {
  errorHandler: (err, req, res, next) => {
    // Send JSON response with status and error message
    return res.status(400).json({
      status: false,
      message: err.message,
    });
  },
};
