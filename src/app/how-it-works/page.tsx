import type { Metadata } from "next";
import { FREE_CANCEL_HOURS, NO_SHOW_DAYS } from "@/lib/bookingflow";

export const metadata: Metadata = { title: "How it works", description: "How renting and hosting on DriveNest works, from request to return." };

export default function HowItWorks() {
  return (
    <div className="wrap">
      <div className="page-head"><span className="eyebrow">How it works</span><h1>From request to return</h1><p>DriveNest connects people who need a car with checked hosts. Here is every step.</p></div>
      <div className="prose section">
        <h2 id="renters">Renting a car</h2>
        <ol>
          <li><strong>Make an account and add your licence.</strong> For self drive trips we need your date of birth and a photo of your driver&apos;s licence. Our team checks it, usually within a day. Hiring with a driver needs neither.</li>
          <li><strong>Find a car and send a request.</strong> Every car shows the daily price, deposit, km allowance, driver and delivery fees before you ask. Nothing is paid at this point.</li>
          <li><strong>The host answers.</strong> Hosts have a few hours to accept or decline, depending on their setting. If they do not answer in time, the request closes on its own and you can book another car.</li>
          <li><strong>Pay the host.</strong> Once accepted, the dates are held for you only. You get the host&apos;s EcoCash or bank details and their phone number. Pay them directly and add your payment reference in the app.</li>
          <li><strong>Collect the car.</strong> Bring your licence and ID. The host checks them, and records the odometer and fuel in the app. Check the numbers match the car before you drive off.</li>
          <li><strong>Return it and review.</strong> Bring the car back on the return day with the same fuel. The host records the km and fuel, and returns your deposit or explains anything kept. Then you review each other.</li>
        </ol>
        <h2>Cancelling</h2>
        <p>You can withdraw a request at any time. After the host accepts, cancelling more than {FREE_CANCEL_HOURS} hours before pick up should cost nothing; closer to pick up, the host may keep part of what you paid. Agree refunds with the host in messages so there is a record. If a confirmed car is not collected within {NO_SHOW_DAYS} days of the pick up day, the booking is released.</p>
        <h2 id="hosts">Hosting</h2>
        <ol>
          <li><strong>Apply once.</strong> Send your ID (and business registration if you are a company). We check it before your cars go public.</li>
          <li><strong>List each car.</strong> Add photos, the price per day, deposit, km limit, whether you offer a driver or delivery, and the registration book. The registration book is encrypted and never shown to renters.</li>
          <li><strong>Answer requests.</strong> You see the renter&apos;s name, trips and reviews, and whether DriveNest checked their licence. Accept or decline with a reason.</li>
          <li><strong>Hand over and take back.</strong> Record km and fuel at both ends, check the renter&apos;s licence in person, and settle the deposit honestly.</li>
          <li><strong>Get paid directly.</strong> Payments go from the renter to you. Mark them as received so your earnings report stays right.</li>
        </ol>
        <h2>Why both sides record km and fuel</h2>
        <p>Most disagreements in car hire are about distance, fuel and scratches. Writing the numbers into the booking at pick up and return, where both of you can see them, settles most of them before they start.</p>
      </div>
    </div>
  );
}
