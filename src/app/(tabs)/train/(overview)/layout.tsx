import { WorkoutResultProvider } from "../workout-result";

// Holds the result of a workout. It's above the page because Finish swaps the
// session logger for Train, and the result stays up while that happens.
export default function TrainLayout({ children }: { children: React.ReactNode }) {
  return <WorkoutResultProvider>{children}</WorkoutResultProvider>;
}
