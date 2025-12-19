const {
  imageHandler,
  generateUniqueSlug,
  imageDeleteHandler,
  HTTPRESPONSE,
  multiImageDeleteHandler,
} = require("../helper/helper");
const {
  categoryModel,
  subCategoryModel,
  subCategoryImagesModel,
} = require("../model/index-model");
const db = require("../config/config");
module.exports = {
  //  GET ALL CATEGORIES SERVICE
  getCategoriesService: async (user, reqQuery) => {
    let { page, sort_by, sort_order } = reqQuery;
    const pageSize = 10;
    const offset = (page - 1) * pageSize;

    // Fetch all categories for a specific user, excluding deleted categories
    const { count: totalRecords, rows: categoryList } =
      await categoryModel.findAndCountAll({
        where: { user_id: user.id, deleted_at: null },
        attributes: [
          "id",
          "category_name",
          "slug",
          "file_src",
          "is_active",
          [
            db.sequelize.literal(
              `IF(file_src IS NOT NULL AND file_src!='',
            CONCAT('${process.env.BASEURL}/category-images/',file_src),
            '${process.env.BASEURL}/default/default.png'
            )
            `
            ),
            "category_image",
          ],
        ],
        raw: true,
        limit: pageSize,
        offset: offset,
        order: [[sort_by, sort_order.toUpperCase()]],
      });
    // console.log(categoryList.length, "uuuuuuuu")
    // console.log(totalRecords,'totalRecords');
    const message =
      categoryList.length > 0
        ? "List of Categories"
        : "There are no Categories currently";

    // Return appropriate response if no categories found
    if (!categoryList.length > 0) {
      return { success: false, status: HTTPRESPONSE.success, message: message };
    }
    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: message,
      data: categoryList,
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

  //  GET ALL CATEGORIES SERVICE WHICH HAVE ATLEAST ONE SUB_CATEGORY
  getCategoriesWithSubcategoriesService: async (user, reqQuery) => {
    // Pagination  Formula
    const { page, sort_by, sort_order } = reqQuery;
    const pageSize = 10;
    const offset = (page - 1) * pageSize;

    // console.log(page,sort_by,sort_order,Math.ceil(totalRecords.length/10))

    // Fetch all categories for a specific user, excluding deleted categories
    const { count: totalRecords, rows: categoryList } =
      await categoryModel.findAndCountAll({
        where: { user_id: user.id, deleted_at: null },
        include: [
          {
            model: subCategoryModel,
            as: "subcategories",
            attributes: [
              "sub_category_name",
              "slug",
              "description",
              "is_active",
            ],
          },
        ],
        attributes: [
          "id",
          "category_name",
          "slug",
          "file_src",
          "is_active",
          [
            db.sequelize.literal(
              `IF(file_src IS NOT NULL AND file_src!='',
              CONCAT('${process.env.BASEURL}/category-images/',file_src),
              '${process.env.BASEURL}/default/default.png'
              )
              `
            ),
            "category_image",
          ],
        ],
        nest: true,
        raw: false,
        limit: pageSize,
        offset: offset,
        order: [[sort_by, sort_order.toUpperCase()]], //ORDER BY ID IN ASCENDING ORDER
      });

    const updatedList = categoryList.filter((row) => {
      const plain = row.get({ plain: true });
      return plain.subcategories.length > 0;
    });

    const message =
      updatedList.length > 0
        ? "List of Categories"
        : "There are no Categories currently";

    // Return appropriate response if no categories found
    if (!updatedList.length > 0) {
      return { success: false, status: HTTPRESPONSE.success, message: message };
    }
    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: message,
      data: updatedList,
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

  //  CREATE CATEGORY SERVICE
  createCategoryService: async (reqBody, reqFile, reqUser) => {
    const { category_name } = reqBody;
    const user = reqUser; //Get From Middleware
    const file = reqFile; //Get from Middleware

    const slug = await generateUniqueSlug(categoryModel, category_name);
    // console.log(slug,'category slug')
    let uploadPath = null;

    // Handle file upload if file is provided
    if (file) {
      // console.log(file, "file...............");
      const fileUpload = await imageHandler(
        file,
        process.env.CategoryImagesFolder
      );
      if (!fileUpload.success) {
        return {
          success: fileUpload.success,
          status: HTTPRESPONSE.badRequest,
          message: fileUpload.message,
        };
      }
      uploadPath = fileUpload.fileName;
    }

    // Create category record in DB
    await categoryModel.create({
      user_id: user.id,
      category_name: category_name,
      slug: slug,
      file_src: uploadPath,
    });

    return {
      success: true,
      status: HTTPRESPONSE.created,
      message: "Category Created Successfully",
    };
  },

  //  UPDATE CATEGORY SERVICE
  updateCategoryService: async (
    reqBody,
    reqFile,
    categoryExist,
    currentCategorySlug
  ) => {
    const { category_name, delete_Image } = reqBody; //Get From User
    const file = reqFile; //Get From MiddleWare

    // console.log(categoryExist, "in service");
    // console.log(currentCategorySlug,'yyyy');
    // console.log(category_name, delete_Image);

    const oldFileSrc = categoryExist.file_src;
    let uploadPath;

    // Handle file replacement
    if (file) {
      if (oldFileSrc) {
        const deleted = await imageDeleteHandler(
          oldFileSrc
        );
      }
      const fileUpload = await imageHandler(
        file,
        process.env.CategoryImagesFolder
      );
      if (!fileUpload.success) {
        return { success: false, status: 400, message: fileUpload.message };
      }
      uploadPath = fileUpload.fileName;
    }
    // Handle file deletion without replacement
    else if (delete_Image === "true") {
      if (oldFileSrc) {
        const deleted = await imageDeleteHandler(
          oldFileSrc
        );
        if (deleted.success) {
          uploadPath = null;
        }
      }
    }
    // Keep old file if no change
    else {
      uploadPath = oldFileSrc;
    }

    const [affecttedRows] = await categoryModel.update(
      {
        category_name: category_name,
        slug: currentCategorySlug,
        file_src: uploadPath,
      },
      { where: { slug: categoryExist.slug } }
    );

    if (!affecttedRows > 0) {
      return {
        success: false,
        status: HTTPRESPONSE.conflict,
        message: "Category Not Updated",
      };
    }

    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: "Category updated successfully",
    };
  },

  //  DELETE CATEGORY SERVICE
  deleteCategoryService: async (reqBody, reqCategoryAndSubCategoryDetails) => {
    const t = await db.sequelize.transaction();
    try {
      const { permanent_delete } = reqBody;
      const {
        category,
        sub_category_ids,
        sub_category_images_ids,
        sub_category_images_to_delete,
      } = reqCategoryAndSubCategoryDetails;

      const categoryImage = category.file_src;

      // // Soft delete
      if (permanent_delete !== true) {
        const affecttedRows = await categoryModel.destroy({
          where: { slug: category.slug },
          individualHooks: true, //Mandatory For manual Soft Delete
        });
        if (affecttedRows === 0) {
          return {
            success: false,
            status: HTTPRESPONSE.conflict,
            message: "Category Already Deleted",
          };
        }
        return {
          success: true,
          status: HTTPRESPONSE.success,
          message: "Category Soft Deleted Successfully",
        };
      }

      // PERMANENT DELETE
      // -------------------------------------------
      // DELETE CATEGORY_IMAGES IF EXISTS
      if (categoryImage) {
        const deleted = await imageDeleteHandler(
          categoryImage,
        );
      }

      // DELETE SUB_CATEGORY_IMAGES IF EXISTS
      if (sub_category_images_to_delete.length > 0) {
        const deleted = await multiImageDeleteHandler(
          sub_category_images_to_delete
        );
        if (!deleted.success) {
          return {
            success: false,
            status: HTTPRESPONSE.badRequest,
            message: "mages Can not Deleted",
          };
        }
        // Permanent Delete SUB_CATEGORY_IMAGES
        await subCategoryImagesModel.destroy({
          where: {
            id: {
              [db.op.in]: sub_category_images_ids,
            },
          },
          force: true,
          transaction: t,
        });
      }

      /**
       * FINALLY PERMANENT DELETE CATEGORY RELATED SUBCATEGORY
       *  AND IMAGES AUTOMATICALLY DELETE VIA HOOKS IN 'index-model.js'
       */
      const affecttedRows = await categoryModel.destroy({
        where: { slug: category.slug },
        paranoid: false,
        force: true, // Hard delete
        transaction: t,
      });

      if (affecttedRows === 0) {
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Category Not Deleted Permanently",
        };
      }
      t.commit();
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Category Permanent Deleted Successfully",
      };
    } catch (error) {
      t.rollback();
    }
  },

  // BULK DELETE CATEGORY SERVICE
  bulkDeleteCategoryService: async (
    reqBody,
    reqBulkCategoryAndSubCategoryDetails
  ) => {
    const t = await db.sequelize.transaction();
    try {
      const { permanent_delete } = reqBody;
      const {
        categoryExist,
        categoryIds,
        categoryImagesToDelete,
        subCategoryIds,
        subCategoryImagesIds,
        subCategoryImagesToDelete,
      } = reqBulkCategoryAndSubCategoryDetails;

      // // Soft delete
      if (permanent_delete !== true) {
        const affecttedRows = await categoryModel.destroy({
          where: {
            id: {
              [db.op.in]: categoryIds,
            },
          },
          individualHooks: true, //Mandatory For manual Soft Delete
        });
        if (affecttedRows === 0) {
          return {
            success: false,
            status: HTTPRESPONSE.conflict,
            message: "Category Already Deleted",
          };
        }
        return {
          success: true,
          status: HTTPRESPONSE.success,
          message: "Category Soft Deleted Successfully",
        };
      }

      // PERMANENT DELETE
      // -------------------------------------------
      // DELETE CATEGORY_IMAGES IF EXISTS
      if (categoryImagesToDelete.length > 0) {
        const deleted = await multiImageDeleteHandler(
          categoryImagesToDelete
        );
        if (!deleted.success) {
          return {
            success: false,
            status: HTTPRESPONSE.badRequest,
            message: "Category Images Can not Deleted",
          };
        }
      }

      // DELETE SUB_CATEGORY_IMAGES IF EXISTS
      if (subCategoryImagesToDelete.length > 0) {
        const deleted = await multiImageDeleteHandler(
          subCategoryImagesToDelete
        );
        if (!deleted.success) {
          return {
            success: false,
            status: HTTPRESPONSE.badRequest,
            message: "Sub_Category Images Can not Deleted",
          };
        }
        // Permanent Delete SUB_CATEGORY_IMAGES
        await subCategoryImagesModel.destroy({
          where: {
            id: {
              [db.op.in]: subCategoryImagesIds,
            },
          },
          force: true,
          transaction: t,
        });
      }

      /**
       * FINALLY PERMANENT DELETE CATEGORY RELATED SUBCATEGORY
       *  AND IMAGES AUTOMATICALLY DELETE VIA HOOKS IN 'index-model.js'
       */
      const affecttedRows = await categoryModel.destroy({
        where: { id: { [db.op.in]: categoryIds } },
        paranoid: false,
        force: true, // Hard delete
        transaction: t,
      });

      if (affecttedRows === 0 || affecttedRows !== categoryIds.length) {
        t.rollback();
        return {
          success: false,
          status: HTTPRESPONSE.conflict,
          message: "Category Not Deleted Permanently",
        };
      }
      t.commit();
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Category Permanent Deleted Successfully",
      };
    } catch (error) {
      t.rollback();
    }
  },
};
