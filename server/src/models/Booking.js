import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    eventTitle: { type: String, required: true }, // snapshot, kept even if the event is later edited/deleted
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userEmail: { type: String, required: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    paymentMethod: { type: String, required: true },
    amount: { type: Number, required: true }
  },
  { timestamps: true }
);

bookingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    ret.eventId = ret.event;
    delete ret._id;
    delete ret.__v;
    delete ret.event;
    delete ret.user;
    return ret;
  }
});

export default mongoose.model('Booking', bookingSchema);
