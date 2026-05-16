import { createRelation, withAutoRemoveSubject } from "bitecs";

export const ChildOf = createRelation(withAutoRemoveSubject);
