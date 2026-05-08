export type NodeBase<K extends string> = {
  kind: K;
};

export type PropertyPathSegment = {
  kind: "PropertyPathSegment";
  name: string;
};

export type CallPathSegment = {
  kind: "CallPathSegment";
  name: string;
};

export type BindingPathSegment = PropertyPathSegment | CallPathSegment;
