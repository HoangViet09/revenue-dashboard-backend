/**
 * Revenue Data MongoDB Model
 */

import mongoose, { Document, Schema } from "mongoose";

export interface IRevenueDataDocument extends Document {
  date: Date;
  posRevenue: number;
  eatclubRevenue: number;
  labourCosts: number;
  covers: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const RevenueDataSchema = new Schema<IRevenueDataDocument>(
  {
    date: {
      type: Date,
      required: true,
      unique: true,
      index: true,
    },
    posRevenue: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    eatclubRevenue: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    labourCosts: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    covers: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: "revenue_data",
  }
);

// Indexes for better query performance
RevenueDataSchema.index({ date: 1 });
RevenueDataSchema.index({ createdAt: 1 });

// Virtual for total revenue
RevenueDataSchema.virtual("totalRevenue").get(function () {
  return this.posRevenue + this.eatclubRevenue;
});

// Virtual for net revenue (total revenue - labour costs)
RevenueDataSchema.virtual("netRevenue").get(function () {
  return this.posRevenue + this.eatclubRevenue - this.labourCosts;
});

// Ensure virtual fields are serialized
RevenueDataSchema.set("toJSON", {
  virtuals: true,
  transform: function (doc, ret) {
    const { _id, __v, ...rest } = ret;
    return rest;
  },
});

// Static methods
interface IRevenueDataModel extends mongoose.Model<IRevenueDataDocument> {
  findByDateRange(
    startDate: Date,
    endDate: Date
  ): mongoose.Query<IRevenueDataDocument[], IRevenueDataDocument>;
  findByWeek(
    weekStart: Date,
    weekEnd: Date
  ): mongoose.Query<IRevenueDataDocument[], IRevenueDataDocument>;
}

RevenueDataSchema.statics.findByDateRange = function (
  startDate: Date,
  endDate: Date
) {
  return this.find({
    date: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ date: 1 });
};

RevenueDataSchema.statics.findByWeek = function (
  weekStart: Date,
  weekEnd: Date
) {
  return (this as any).findByDateRange(weekStart, weekEnd);
};

// Instance methods
RevenueDataSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.totalRevenue = this.totalRevenue;
  obj.netRevenue = this.netRevenue;
  return obj;
};

export const RevenueData = mongoose.model<
  IRevenueDataDocument,
  IRevenueDataModel
>("RevenueData", RevenueDataSchema);
