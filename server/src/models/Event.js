import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    date: { type: String, required: true }, // stored as YYYY-MM-DD to match the existing frontend
    time: { type: String, default: '' },
    location: { type: String, default: '' },
    category: { type: String, default: 'Conference' },
    price: { type: Number, default: 0, min: 0 },
    capacity: { type: Number, default: 0, min: 0 },
    registered: { type: Number, default: 0, min: 0 },
    // Data-URL (base64) or a regular image URL. Kept simple to match how the
    // frontend already uploads images (FileReader -> base64), no separate
    // file-storage service required.
    image: { type: String, default: '' }
  },
  { timestamps: true }
);

eventSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export default mongoose.model('Event', eventSchema);
