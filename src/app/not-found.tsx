import { Empty } from "@/components/bits";

export default function NotFound() {
  return (
    <div className="wrap section">
      <div className="card"><Empty icon="road" title="Wrong turn"><p>That page does not exist or is no longer available.</p><a className="btn amber" href="/cars">Find a car</a></Empty></div>
    </div>
  );
}
