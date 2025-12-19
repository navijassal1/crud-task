// Import required modules and utilities
const { userModel } = require("../model/index-model"); // User model from Sequelize
const path = require("path"); // Node.js path module for handling file paths
const fs = require("fs"); // File system module
const fsPromises = require("fs/promises"); // Promise-based FS operations
const { nanoid } = require("nanoid"); // Generate unique IDs for file names
const db = require("../config/config"); // Sequelize DB config

const op = db.op; // Sequelize operators (e.g., Op.like, Op.gt)

// Export a set of utility functions
module.exports = {
  // Generate Unix timestamp in seconds
  unixTimeStamp() {
    const time = Math.floor(Date.now() / 1000);
    return time;
  },

  // Standard JSON response for success
  response(res, success, status, message, data = {}) {
    return res.status(status).json({
      success: success,
      message: message,
      data: data,
    });
  },

  // Standard JSON response for errors (with validation errors)
  errorResponse(res, success, status, message, err) {
    // console.log(err.errors, "ooooooooooooooo");
    const messages = {};
    err.array().forEach((error) => {
      // console.log(">>>>>.", error.validatorKey);
      messages[error.path] = error.msg;
    });

    return res.status(status).json({
      success: success,
      message: message,
      error: messages,
    });
  },

  // Shortcut for unauthorized response
  unauthorized(res) {
    return module.exports.response(res, false, 401, "Unauthorized", {});
  },

  // Create a "base slug" from a string or array of strings
  createBaseSlug: (nameParts) => {
    // set use for remove duplicates
    const clean = (str) =>
      str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const parts = Array.isArray(nameParts) ? nameParts : [nameParts];
    // console.log(parts,'parts')
    const base = [
      ...new Set(
        parts.flatMap((item) => {
          return clean(item).split("-");
        })
      ),
    ];
    // console.log(base,'base')
    return base.join("-"); //convert array into string
  },

  // Generate a unique slug for a database record
  generateUniqueSlug: async (model, nameParts) => {
    // console.log(nameParts,'nameparts')
    const baseSlug = module.exports.createBaseSlug(nameParts);

    // Check existing slugs in the database Including Deleted Rows;
    const slugExists = await model.findAll({
      where: { slug: { [op.like]: `${baseSlug}%` } },
      paranoid: false,
      attributes: ["id", "slug"],
      raw: true,
    }); // find all slugs which same like current slug
    // console.log(slugExists, "Slug Exists");
    // if slug not exists in db then return baseSlug
    if (slugExists.length === 0) {
      // return baseSlug;
      return baseSlug;
    }
    // if slug exists in db then create SET which stores unique values only
    // Track used numeric suffixes
    const usedNumber = new Set();
    // console.log(baseSlug, "base Slug");

    slugExists.forEach((row) => {
      if (baseSlug === row.slug) {
        usedNumber.add(0);
      } else {
        // this convert slug into 3 parts ['navi'] ['jassal'] [1]
        const parts = row.slug.split("-");

        //this line gets last index of array which in basically number of slug
        const last = Number(parts[parts.length - 1]);

        //then add it into SET
        usedNumber.add(last);
      }
    });

    /**
     * This is used to generate new number
     * we check in loop which number exists in used number
     * when it become false it return new number (n)
     ***/
    let n = 0;
    while (usedNumber.has(n)) {
      n++;
    }
    return n === 0 ? baseSlug : `${baseSlug}-${n}`;
  },

  // Check if a username already exists
  findUserName: async (username) => {
    const findUserName = await userModel.findOne({
      where: { slug: username },
      raw: true,
    });
    // console.log(findUserName, "find username");
    if (findUserName) {
      return { success: false };
    }
    return { success: true };
  },

  // Handle single image upload
  imageHandler: async (file, folder) => {
    try {
      console.log("1");
      // Ensure folder exists
      const uploadDir = path.join(process.cwd(), "/public/", folder);
      // console.log('upload dir',uploadDir)

      fs.mkdirSync(uploadDir, { recursive: true });

      const extName = path.extname(file.name); //extract extension from name
      const basename = path.basename(file.name, extName); //extract basename from name
      const cleanName = basename.replace(/\s+/g, "_"); //replace white spaces with '_'

      const fileName = `${cleanName}${nanoid()}${module.exports.unixTimeStamp()}${extName}`;
      // console.log(fileName,'fileName')

      const uploadPath = uploadDir + fileName; //make directory for image then move it into that folder

      await file.mv(uploadPath); // move file to upload folder
      return {
        success: true,
        fileName: folder + fileName,
      };
    } catch (err) {
      return {
        success: false,
        message: "File Not uploaded",
        error: err,
      };
    }
  },

  // Delete single image
  imageDeleteHandler: async (fileName) => {
    try {
      // console.log("in delete  ");
      const imagePath = path.join(process.cwd(), "/public/", fileName);
      // console.log(imagePath, "image path");
      const exists = fs.existsSync(imagePath);

      if (exists) {
        await fsPromises.unlink(imagePath);
        return { success: true, message: "File deleted successfully" };
      }
      return { success: false, message: "File Not Exists in Folder" };
    } catch (err) {
      return { success: false, message: "Something went wrong" };
    }
  },

  // Handle multiple image uploads
  multiImageHandler: async (files, folder) => {
    const uploadDir = path.join(process.cwd(), "/public/", folder);

    fs.mkdirSync(uploadDir, { recursive: true });

    const images = Array.isArray(files) ? files : [files];

    const uploadImages = images.map(async (file) => {
      const extName = path.extname(file.name); //extract extension from name
      const basename = path.basename(file.name, extName); //extract basename from name
      const cleanName = basename.replace(/\s+/g, "_"); //replace white spaces with '_'

      const fileName = `${cleanName}${nanoid()}${module.exports.unixTimeStamp()}${extName}`;
      // console.log(fileName,'fileName')

      const uploadPath = uploadDir + fileName; //make directory for image then move it into that folder
      try {
        await file.mv(uploadPath); // move file to upload folder
        return folder + fileName;
      } catch (err) {
        return {
          success: false,
          message: "File Not uploaded",
          error: err,
        };
      }
    });
    const returnImages = await Promise.all(uploadImages);

    return { success: true, fileName: returnImages };
  },

  // Delete multiple images
  multiImageDeleteHandler: async (deleteImagesPaths) => {
    try {
      // check inputs are array
      const imagesToDelete = Array.isArray(deleteImagesPaths)
        ? deleteImagesPaths
        : [deleteImagesPaths];

      console.log(imagesToDelete, "images to delete");

      // Delete files from disk
      for (const fileName of imagesToDelete) {
        const imagePath = path.join(process.cwd(), "/public/", fileName);
        if (fs.existsSync(imagePath)) {
          await fsPromises.unlink(imagePath);
          console.log(`Deleted file: ${fileName}`);
        } else {
          console.log(`File not found: ${fileName}`);
        }
      }
      // Return remaining images to update DB
      return { success: true };
    } catch (err) {
      throw new Error("Something went wrong while deleting images");
    }
  },

  // HTTP status codes for consistency
  HTTPRESPONSE: {
    success: 200,
    created: 201,
    badRequest: 400,
    unauthorized: 401,
    notFound: 404,
    conflict: 409,
    serverError: 500,
  },
};
