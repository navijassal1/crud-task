//internal module
const db = require("../config/config");
const {
  subCategoryModel,
  subCategoryImagesModel,
} = require("../model/index-model");

const {
  generateUniqueSlug,
  multiImageDeleteHandler,
  multiImageHandler,
  HTTPRESPONSE,
} = require("../helper/helper");

module.exports = {
  /**
   * SERVICE: Get All Sub Categories
   * - Fetches subcategories for a category
   * - Joins images and generates full image URLs
   * - Ensures default image when none exists
   */
  getSubCategoriesService: async (categoryExist, reqQuery) => {
    let { page, sort_by, sort_order } = reqQuery;
    const pageSize = 10;
    const offset = (page - 1) * pageSize;

    // fetch all Sub Categories On the Basis Of Category Id
    const category = categoryExist;
    const totalRecords = await subCategoryModel.count({
      where: { category_id: category.id, deleted_at: null },
    });

    const subCategoryList = await subCategoryModel.findAll({
      where: { category_id: category.id, deleted_at: null },
      raw: false,
      include: [
        {
          model: subCategoryImagesModel,
          as: "sub_category_images",
          attributes: [
            "id",
            "file_src",
            [
              db.sequelize.literal(
                `IF(file_src IS NOT NULL AND file_src!='',
                CONCAT('${process.env.BASEURL}',file_src),
                '${process.env.BASEURL}/default/default.png'
                )`
              ),
              "sub_category_image",
            ],
          ],
        },
      ],
      attributes: [
        "id",
        "sub_category_name",
        "slug",
        "description",
        "is_active",
      ],
      nest: true,
      limit: pageSize,
      offset: offset,
      order: [[sort_by, sort_order.toUpperCase()]],
    });

    // console.log(totalRecords, "totalRecords", subCategoryList.length);
    const message =
      subCategoryList.length > 0
        ? "List of Sub Categories"
        : "There are no Sub Categories currently";
    if (!subCategoryList > 0) {
      return { success: false, status: 200, message: message };
    }
    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: message,
      data: subCategoryList,
      data_details: {
        current: Number(page),
        total_data: totalRecords,
        from: offset + 1,
        to: offset + pageSize,
        total_pages: Math.ceil(totalRecords / pageSize),
        sort_by: sort_by,
        sort_order: sort_order.toUpperCase(),
      },
    };
  },

  /**
   * SERVICE: Create Sub Category
   * - Creates subcategory with unique slug
   * - Uploads multiple images
   * - Inserts image records in database
   * - Uses transaction to ensure atomic operations
   */
  createSubCategoryService: async (reqBody, reqFile, reqCategory) => {
    const t = await db.sequelize.transaction();
    // console.log(reqCategory, "hhhhhhhhhh");
    try {
      const { sub_category_name, description } = reqBody;
      const files = reqFile;

      // Generate unique slug
      const slug = await generateUniqueSlug(
        subCategoryModel,
        sub_category_name
      );

      // Create main subcategory
      const subCategory = await subCategoryModel.create(
        {
          category_id: reqCategory.id,
          sub_category_name: sub_category_name,
          slug: slug,
          description: description,
        },
        { transaction: t }
      );

      // Upload Multiple Images
      let uploadedImages = [];
      if (files) {
        const upload = await multiImageHandler(
          files,
          process.env.SubCategoryImagesFolder
        );

        if (!upload.success) {
          await t.rollback();
          return {
            success: false,
            status: HTTPRESPONSE.conflict,
            message: upload.message,
          };
        }

        uploadedImages = upload.fileName; // Array of image names
      }

      // Insert image rows
      if (uploadedImages.length > 0) {
        const imageRows = uploadedImages.map((img) => ({
          sub_category_id: subCategory.id,
          file_src: img,
        }));

        await subCategoryImagesModel.bulkCreate(imageRows, { transaction: t });
      }

      await t.commit();

      return {
        success: true,
        status: HTTPRESPONSE.created,
        message: "Sub Category created successfully",
        // data: {
        //   id: subCategory.id,
        //   slug: subCategory.slug,
        //   uploaded_images: uploadedImages,
        // },
      };
    } catch (err) {
      await t.rollback();
      console.error(err);
      return {
        success: false,
        status: 500,
        message: "Internal server error",
        error: err.message,
      };
    }
  },

  /**
   * SERVICE: Update Sub Category
   * - Deletes selected images from disk + DB
   * - Uploads new images & updates DB
   * - Updates subcategory data (name, slug, description)
   * - Fully transactional to avoid partial updates
   */
  /**
   *
   * @param {*} reqBody
   * @param {*} reqFiles
   * @param {*} subCategory
   * @param {*} reqCurrentSubcategorySlug
   * @param {*} reqImagesToDelete
   * @param {*} reqDeleteIds
   * @returns
   */
  updateSubCategoryService: async (
    reqBody,
    reqFiles,
    reqSubCategoryExistDetails,
    reqCurrentSubcategorySlug,
    reqImagesInfo
  ) => {
    const t = await db.sequelize.transaction();
    try {
      const { sub_category_name, description } = reqBody;
      const files = reqFiles;
      const { subCategory } = reqSubCategoryExistDetails;
      const { pathsToDelete, idsToDelete } = reqImagesInfo;

      // console.log(
      //   sub_category_name,
      //   description,
      //   files,
      //   subCategory,
      //   pathsToDelete,
      //   idsToDelete,
      //   "uuuuuuuuuuu"
      // );

      // Delete images selected by user

      if (pathsToDelete.length > 0) {
        // Delete actual files
        const deleted = await multiImageDeleteHandler(pathsToDelete);
        if (!deleted.success) {
          t.rollback();
          return {
            success: false,
            status: HTTPRESPONSE.conflict,
            message: "Images Can not Deleted",
          };
        }

        // Remove from DB
        await subCategoryImagesModel.destroy({
          where: {
            id: {
              [db.op.in]: idsToDelete,
            },
          },
          force: true,
          transaction: t,
        });
      }

      // Upload new images
      let newUploadedImages = [];

      if (files) {
        // console.log('4')
        const upload = await multiImageHandler(
          files,
          process.env.SubCategoryImagesFolder
        );
        // console.log('5',upload)
        if (!upload.success) {
          await t.rollback();
          return {
            success: false,
            status: HTTPRESPONSE.conflict,
            message: upload.message,
          };
        }

        newUploadedImages = upload.fileName;
      }

      // Insert new images in DB
      if (newUploadedImages.length > 0) {
        const rows = newUploadedImages.map((img) => ({
          sub_category_id: subCategory.id,
          file_src: img,
        }));
        await subCategoryImagesModel.bulkCreate(rows, { transaction: t });
      }

      // Update main subcategory record
      await subCategoryModel.update(
        {
          sub_category_name,
          slug: reqCurrentSubcategorySlug,
          description,
        },
        { where: { id: subCategory.id }, transaction: t }
      );

      await t.commit();

      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Sub Category updated successfully",
        updated_slug: reqCurrentSubcategorySlug,
      };
    } catch (err) {
      await t.rollback();
      console.error(err);

      return {
        success: false,
        status: HTTPRESPONSE.serverError,
        message: "Internal error",
        error: err.message,
      };
    }
  },

  /**
   * SERVICE: Delete Sub Category (Soft or Permanent)
   * - Soft delete (default)
   * - Permanent delete also removes all images from DB & disk
   */
  deleteSubCategoryService: async (reqBody, reqSubCategoryExistDetails) => {
    const { permanent_delete } = reqBody;
    const { subCategory, imagesToDelete } = reqSubCategoryExistDetails;

    // SOFT DELETE
    if (permanent_delete !== true) {
      const affecttedRows = await subCategoryModel.destroy({
        where: { id: subCategory.id },
      });

      if (affecttedRows === 0) {
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Sub Category Already Soft Deleted",
        };
      }
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Sub Category Soft Deleted Successfully",
      };
    }

    // Delete images from disk
    if (imagesToDelete.length > 0) {
      const deleted = await multiImageDeleteHandler(imagesToDelete);
      if (!deleted.success) {
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Images Can not Deleted",
        };
      }

      await subCategoryImagesModel.destroy({
        where: { sub_category_id: subCategory.id },
        force: true,
      });
    }

    // Now permanently delete subcategory record

    const affectedRows = await subCategoryModel.destroy({
      where: { id: subCategory.id },
      force: true,
    });

    if (affectedRows === 0) {
      return {
        success: false,
        status: HTTPRESPONSE.conflict,
        message: "Sub Category not deleted permanently",
      };
    }

    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: "Sub Category permanently deleted successfully",
    };
  },

  // BULK DELETED SUB_CATEGORIES
  bulkDeleteSubCategoryService: async (reqBody, reqSubCategoryExistDetails) => {
    const { permanent_delete } = reqBody;
    const { subCategoriesIds, subCategoryImagesIds, subCategoryImages } =
      reqSubCategoryExistDetails;
    // console.log(subCategoriesIds, subCategoryImagesIds, subCategoryImages);

    //   // SOFT DELETE
    if (permanent_delete !== true) {
      const affecttedRows = await subCategoryModel.destroy({
        where: {
          id: {
            [db.op.in]: subCategoriesIds,
          },
        },
      });

      if (affecttedRows === 0) {
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Sub Category Already Soft Deleted",
        };
      }
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Sub Category Soft Deleted Successfully",
      };
    }

    //   // Delete images from disk
    if (subCategoryImages.length > 0) {
      const deleted = await multiImageDeleteHandler(subCategoryImages);
      if (!deleted.success) {
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Images Can not Deleted",
        };
      }

      await subCategoryImagesModel.destroy({
        where: {
          sub_category_id: {
            [db.op.in]: subCategoryImagesIds,
          },
        },
        force: true,
      });
    }

    //   // Now permanently delete subcategory record

    const affectedRows = await subCategoryModel.destroy({
      where: {
        id: {
          [db.op.in]: subCategoriesIds,
        },
      },
      force: true,
    });

    if (affectedRows === 0) {
      return {
        success: false,
        status: HTTPRESPONSE.conflict,
        message: "Sub Category not deleted permanently",
      };
    }

    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: "Sub Category permanently deleted successfully",
    };
  },
};
