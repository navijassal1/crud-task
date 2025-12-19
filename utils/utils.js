const { HTTPRESPONSE, response } = require("../helper/helper");
const path = require("path");
module.exports = {
  /**
   * validateFileIsNotArray
   * -----------------------------------------------------
   * Ensures a single file is uploaded under `req.files.file`
   * - Rejects if multiple files are sent
   * - Validates file type (png, jpeg, jpg, webp, gif)
   * - Attaches the single file to req.file for controller use
   */

  validateFileIsNotArray: async (req, res, next) => {
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif",
    ];
    // Express_fileUpload places uploaded files under req.files

    const file = req.files?.file || null;

    if (file) {
      // Check if the uploaded file is an array (means multiple files)
      const fileIsArray = Array.isArray(file, "is array");

      if (fileIsArray) {
        return response(
          res,
          false,
          HTTPRESPONSE.badRequest,
          "Single Image Supported Only"
        );
      }
      // Check MIME type for allowed image types
      if (!allowedTypes.includes(file.mimetype)) {
        return response(
          res,
          false,
          HTTPRESPONSE.badRequest,
          "Unsupported file type. Only PNG and JPEG images are allowed."
        );
      }
    }
    // Attach validated file to req.file
    req.file = file;
    next();
  },
  /**
   * validateMultipleFiles
   * -----------------------------------------------------
   * Allows single or multiple image uploads.
   * - Ensures all files are valid image types
   * - Converts single file → array for consistent handling
   * - Attaches validated image list to req.files
   */

  validateMultipleFiles: async (req, res, next) => {
    // Express_fileUpload places uploaded files under req.files
    const files = req.files?.file || null;
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif",
    ];

    if (files) {
      // Normalize: always treat files as an array
      const images = Array.isArray(files) ? files : [files];

      // Validate each uploaded file
      for (const img of images) {
        if (!allowedTypes.includes(img.mimetype)) {
          return response(
            res,
            false,
            HTTPRESPONSE.badRequest,
            "Unsupported file type. Only PNG and JPEG images are allowed."
          );
        }
      }
      // Replace req.files.file with normalized array for consistency
      req.files = images;
    }
    next();
  },
};
