const userModel = require("./user-model");
const userDevicesModel = require("./user-devices-model");
const categoryModel = require("./category-model");
const subCategoryModel = require("./sub-category-model");
const subCategoryImagesModel = require("./sub-category-images-model");



async function syncModels() {
  try {
    await subCategoryImagesModel.drop();
    await subCategoryModel.drop(); // child drop first
    await categoryModel.drop(); //parent drop second
    await userDevicesModel.sync({ force: true });
    await userModel.sync({ force: true });
    await categoryModel.sync({ force: true }); // parent first create categories first
    await subCategoryModel.sync({ force: true }); //child second then subcategories
    await subCategoryImagesModel.sync({ force: true });
    console.log("All models synced successfully!");
  } catch (error) {
    console.log(error);
  }
}

// syncModels();

//USER TO CATEGORY ASSOCIATION

userModel.hasMany(categoryModel, {
  foreignKey: "user_id",
  onDelete: "CASCADE",
  as: "categories",
  hooks: true,
});

categoryModel.belongsTo(userModel, {
  foreignKey: "user_id",
  as: "users",
});

//CATEGORY TO SUB-CATEGORY ASSOCIATION
categoryModel.hasMany(subCategoryModel, {
  foreignKey: "category_id",
  onDelete: "CASCADE",
  as: "subcategories",
  hooks: true,
});

subCategoryModel.belongsTo(categoryModel, {
  foreignKey: "category_id",
  as: "category",
});


// SUB-CATEGORY TO IMAGES ASSOCIATION
subCategoryModel.hasMany(subCategoryImagesModel, {
  foreignKey: "sub_category_id",
  as: "sub_category_images",
  onDelete: "CASCADE",
  hooks: true,
});

subCategoryImagesModel.belongsTo(subCategoryModel, {
  foreignKey: "sub_category_id",
  as: "subcategory",
});

//AFTER USER DELETE AUTOMATICALLY CALLED

userModel.beforeDestroy(async (user, options) => {
  await userModel.update(
    { is_active: false },
    {
      where: {
        id: user.id,
      },
      transaction: options.transaction,
      individualHooks: true,
    }
  );
  // console.log("Soft Deleting All Categories...");
  await categoryModel.destroy({
    where: { user_id: user.id },
    transaction: options.transaction,
    individualHooks: true,
  });
});

categoryModel.beforeDestroy(async (category, options) => {
  // Soft deactivate the category
  await categoryModel.update(
    { is_active: false },
    {
      where: { id: category.id },
      transaction: options.transaction,
      individualHooks: true,
    }
  );

  // console.log("Soft deleting all subcategories...");

  // Soft deactivate all subcategories
  await subCategoryModel.update(
    { is_active: false },
    {
      where: { category_id: category.id },
      transaction: options.transaction,
      individualHooks: true,
    }
  );

  // Soft delete subcategories
  await subCategoryModel.destroy({
    where: { category_id: category.id },
    transaction: options.transaction,
    individualHooks: true,
  });
});

// AFTER RESTORE USER AUTOMATICALLY CALLED
userModel.addHook("afterRestore", async (user, options) => {
  await userModel.update(
    { is_active: true },
    {
      where: {
        id: user.id,
      },
      individualHooks: true,
    }
  );
  // Restore all categories belonging to this user
  // console.log("Restore categories");

  await categoryModel.restore({
    where: { user_id: user.id },
    transaction: options.transaction,
    individualHooks: true,
  });
});

// AFTER RESTORE CATEGORY AUTOMATICALLY CALLED
categoryModel.addHook("afterRestore", async (category, options) => {
  await categoryModel.update(
    { is_active: true },
    {
      where: {
        user_id: category.user_id,
      },
      transaction: options.transaction,
      individualHooks: true,
    }
  );
  // Restore all subcategories belonging to this user-category
  // console.log("Restore Subcategories");
  await subCategoryModel.update(
    { is_active: true },
    {
      where: {
        category_id: category.id,
      },
      transaction: options.transaction,
      individualHooks: true,
    }
  );
  await subCategoryModel.restore({
    where: { category_id: category.id },
    transaction: options.transaction,
    individualHooks: true,
  });
});

module.exports = {  
  userModel,
  userDevicesModel,
  categoryModel,
  subCategoryModel,
  subCategoryImagesModel,
};
