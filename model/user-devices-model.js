//internal module
const db = require("../config/config");

const { Sequelize, sequelize, model, datatype, op } = db;

class userDevicesModel extends model {}

userDevicesModel.init(
  {
    id: {
      type: datatype.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: datatype.INTEGER,
    },
    access_token: {
      type: datatype.STRING,
    },
    refresh_token: {
      type: datatype.STRING,
    },
    device_id: {
      type: datatype.STRING,
    },
    device_type: {
      type: datatype.STRING,
    },
  },
  {
    sequelize,
    tableName: "user_devices",
    timestamps: true,
    paranoid: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  }
);


module.exports = userDevicesModel;
