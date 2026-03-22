const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

/**
 * Cloud Function to prevent double booking of the same time slot at a specific center.
 * This runs on every booking creation.
 */
exports.validateBooking = functions.firestore
    .document('bookings/{bookingId}')
    .onCreate(async (snap, context) => {
        const booking = snap.data();
        const centerId = booking.centerId;
        const scheduledAt = booking.scheduledAt; // Timestamp

        const db = admin.firestore();
        
        // Check if center exists
        const centerDoc = await db.collection('centers').doc(centerId).get();
        if (!centerDoc.exists) {
            console.error('Center does not exist');
            return snap.ref.update({ status: 'cancelled', error: 'Invalid center' });
        }

        // Check for existing confirmed bookings at the same time
        const existingBookings = await db.collection('bookings')
            .where('centerId', '==', centerId)
            .where('scheduledAt', '==', scheduledAt)
            .where('status', 'in', ['pending', 'confirmed'])
            .get();

        // If there's already a booking at this time (excluding the current one)
        if (existingBookings.size > 1) {
            console.log('Double booking detected for time:', scheduledAt.toDate());
            return snap.ref.update({ 
                status: 'cancelled', 
                error: 'This time slot is already taken' 
            });
        }

        // Auto-confirm if logic permits, or leave as pending
        return snap.ref.update({ status: 'confirmed' });
    });
