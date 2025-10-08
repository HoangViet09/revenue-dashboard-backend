/**
 * Event MongoDB Model
 */

import mongoose, { Document, Schema } from "mongoose";
import { EventImpactType } from "../types";

export interface IEventDocument extends Document {
  date: Date;
  type: EventImpactType;
  impact: number;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const EventSchema = new Schema<IEventDocument>(
  {
    date: {
      type: Date,
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["positive", "negative"] as EventImpactType[],
    },
    impact: {
      type: Number,
      required: true,
      min: -100,
      max: 100,
    },
    description: {
      type: String,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    collection: "events",
  }
);

// Indexes for better query performance
EventSchema.index({ date: 1 });
EventSchema.index({ type: 1 });
EventSchema.index({ createdAt: 1 });

// Static methods
interface IEventModel extends mongoose.Model<IEventDocument> {
  findByDateRange(
    startDate: Date,
    endDate: Date
  ): mongoose.Query<IEventDocument[], IEventDocument>;
  findByDate(date: Date): mongoose.Query<IEventDocument[], IEventDocument>;
  findByType(
    type: EventImpactType
  ): mongoose.Query<IEventDocument[], IEventDocument>;
}

EventSchema.statics.findByDateRange = function (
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

EventSchema.statics.findByDate = function (date: Date) {
  return this.find({ date });
};

EventSchema.statics.findByType = function (type: EventImpactType) {
  return this.find({ type });
};

// Instance methods
EventSchema.methods.isPositive = function () {
  return this.type === "positive";
};

EventSchema.methods.isNegative = function () {
  return this.type === "negative";
};

export const Event = mongoose.model<IEventDocument, IEventModel>(
  "Event",
  EventSchema
);
