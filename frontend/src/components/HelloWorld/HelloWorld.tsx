export interface HelloWorldProps {
  /** Text to show, already translated by the caller. */
  greeting: string;
}

export function HelloWorld({ greeting }: HelloWorldProps) {
  return <p>{greeting}</p>;
}
