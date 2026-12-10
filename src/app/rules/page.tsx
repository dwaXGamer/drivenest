import type { Metadata } from "next";

export const metadata: Metadata = { title: "Community rules" };

export default function Rules() {
  return (
    <div className="wrap">
      <div className="page-head"><span className="eyebrow">Community rules</span><h1>Fair for renters and hosts</h1><p>Short rules everyone agrees to when they join.</p></div>
      <div className="prose section">
        <h2>Everyone</h2>
        <ul>
          <li>Use your real name, phone number and documents.</li>
          <li>Keep bookings, payments and changes inside DriveNest messages so there is a record.</li>
          <li>Be respectful. No insults or threats, in messages or reviews.</li>
          <li>Reviews describe the trip honestly. No private details, no reviews in exchange for favours.</li>
        </ul>
        <h2>Renters</h2>
        <ul>
          <li>Only the person on the booking drives a self drive car, with a valid licence.</li>
          <li>Return the car on time, with the same fuel, as clean as you found it.</li>
          <li>Tell the host straight away about any accident, damage, warning light or police stop.</li>
          <li>Do not cross the border unless the host agreed to it in the booking.</li>
          <li>No smoking, off-road driving or carrying goods for hire unless the host agrees.</li>
        </ul>
        <h2>Hosts</h2>
        <ul>
          <li>Only list cars you own or may rent out, that are roadworthy, licensed and insured for hire.</li>
          <li>Photos, year, features and prices must match the real car.</li>
          <li>Check the renter&apos;s licence and ID in person before handing over the keys.</li>
          <li>Answer requests in time, and do not cancel confirmed bookings unless you must.</li>
          <li>Return deposits promptly. Anything kept must be explained in the booking.</li>
          <li>Never ask renters to pay outside the agreed price.</li>
        </ul>
        <p>Breaking these rules can lead to cars being hidden or accounts being suspended. Questions? Visit <a href="/help">Help</a>.</p>
      </div>
    </div>
  );
}
