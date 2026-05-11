grammar SevenPlay2D

import 'seven-play-core';

// interface Program {
//     config?: Config
//     root: Entity
//     sprites?: Sprites
//     sounds?: Sounds
// }

// interface Entity {
//     name?: string
//     children: Entity[]
//     components: Component[]
//     systems: System[]
//     events: Event[]
// }

// interface BuiltinScalar {
//     name: string
// }

// interface AccessExpr {
//     access: Access[]
// }

// interface ControllerAccessExpr extends AccessExpr {
//     controller: @SoundControllerSystem
// }

// interface EntityAccessExpr extends AccessExpr {
//     entity: @Entity
// }

// interface Access {
//     member: string
// }

// interface PropertyAccess extends Access {
// }

// interface CallAccess extends Access {
// }

entry Program2D : Program;
// entry Program returns Program:
//     ProgramRootFirst | ProgramConfigFirst | ProgramSpritesFirst;

// ProgramRootFirst returns Program:
//     root=RootEntity (config=Config sprites=Sprites | sprites=Sprites config=Config | config=Config | sprites=Sprites)? sounds=Sounds?;

// ProgramConfigFirst returns Program:
//     config=Config (sprites=Sprites root=RootEntity | root=RootEntity sprites=Sprites | root=RootEntity) sounds=Sounds?;

// ProgramSpritesFirst returns Program:
//     sprites=Sprites (config=Config root=RootEntity | root=RootEntity config=Config | root=RootEntity) sounds=Sounds?;



// Config:
//     'config' '{'
//         ConfigSections
//     '}' ';';

// fragment ConfigSections:
//     ('background' background=STRING';')?;

// Sprite: name=ID src=STRING;
// Sprites: 'sprites' '[' (items+=Sprite (',' items+=Sprite)*)? ']' ';';
// Sound: name=ID src=STRING;
// Sounds: 'sounds' '[' (items+=Sound (',' items+=Sound)*)? ']' ';';

// RootEntity returns Entity:
//     'entity' RootEntityBody;

// ChildEntity returns Entity:
//     ChildEntityBody;

// fragment RootEntityBody:
//     '{'
//         EntitySectionList
//     '}' ';';

// fragment ChildEntityBody:
//     '{'
//         EntitySectionList
//         'name' name=ID';'
//         EntitySectionList
//     '}' ';';

// fragment EntitySectionList:
//     (EntityChildrenSection | EntityComponentsSection | EntitySystemsSection | EntityEventsSection)*;

// fragment EntityChildrenSection:
//     'children' '[' (children+=ChildEntity)* ']' ';';

// fragment EntityComponentsSection:
//     'components' '[' (components+=Component';')* ']' ';';

// fragment EntitySystemsSection:
//     'systems' '[' (systems+=System';')* ']' ';';

// fragment EntityEventsSection:
//     'events' '[' (events+=Event)* ']' ';';

// Component:
//     AnchorComponent |
//     CircleComponent |
//     DirComponent |
//     HexColorComponent |
//     OpacityComponent |
//     OutlineComponent |
//     PolygonComponent |
//     PosComponent |
//     RectComponent |
//     RgbColorComponent |
//     RotateComponent |
//     ScaleVec2Component |
//     ScaleScalarComponent |
//     SpeedComponent |
//     SpriteComponent |
//     TextComponent |
//     VelocityComponent;

// AnchorValue returns string:
//     'center' |
//     'topleft' |
//     'topright' |
//     'bottomleft' |
//     'bottomright';

// AnchorComponent: 'anchor' anchor=AnchorValue;
// CircleComponent: 'circle' radius=ScalarExpr;
// HexColorComponent: 'hexColor' hex=STRING;
// OpacityComponent: 'opacity' opacity=ScalarExpr;
// OutlineComponent: 'outline' width=ScalarExpr (options+=OutlineOption)*;
// PolygonComponent: 'polygon' '[' (vertices+=Vec2LiteralExpr (',' vertices+=Vec2LiteralExpr)*)? ']' ';';
// PosComponent: 'pos' pos=Vec2Expr;
// RectComponent: 'rect' width=ScalarExpr height=ScalarExpr;
// RgbColorComponent: 'rgbColor' r=ScalarExpr g=ScalarExpr b=ScalarExpr;
// RotateComponent: 'rotate' angle=ScalarExpr;
// ScaleScalarComponent: 'scale' scale=ScalarExpr;
// ScaleVec2Component: 'scale' scale=Vec2Expr;
// SpeedComponent: 'speed' speed=ScalarExpr;
// SpriteComponent: 'sprite' spriteRef=[Sprite:ID];
// TextComponent: 'text' content=StringExpr;
// DirComponent: 'dir' dir=Vec2Expr;
// VelocityComponent: 'velocity' velocity=Vec2Expr;

// OutlineOption:
//     OutlineColorOption |
//     OutlineOpacityOption;

// OutlineColorOption: 'color' color=STRING;
// OutlineOpacityOption: 'opacity' opacity=ScalarExpr;

// Vec2Expr: EntityVec2AccessExpr | Vec2LiteralExpr;
// Vec2LiteralExpr: x=ScalarExpr y=ScalarExpr;

// StringExpr: ConditionalStringExpr | ConcatStringExpr | FixedStringExpr | StringLiteralExpr;
// StringLiteralExpr: value=STRING;
// ConcatStringExpr: 'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';
// FixedStringExpr: 'fixed' '(' value=ScalarExpr ')' digits=NUMBER;
// ConditionalStringExpr: 'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;

// ScalarExpr infers ScalarExpr:
//     ScalarAddExpr;

// ScalarAddExpr infers ScalarExpr:
//     ScalarMulExpr
//     ({infer AddScalarExpr.left=current} '+' right=ScalarMulExpr
//     | {infer SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

// ScalarMulExpr infers ScalarExpr:
//     ScalarPrimaryExpr
//     ({infer MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr
//     | {infer DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr)*;

// ScalarPrimaryExpr infers ScalarExpr:
//     NumberLiteralExpr |
//     ControllerAccessExpr |
//     BuiltinScalarRefExpr |
//     EntityScalarAccessExpr |
//     LocalScalarRefExpr |
//     '(' ScalarExpr ')';

// NumberLiteralExpr: {infer NumberLiteralExpr} value=NUMBER;
// BuiltinScalarRefExpr:
//     builtin=[BuiltinScalar:BuiltinScalarName];
// BuiltinScalarName returns string:
//     'dt' |
//     'width' |
//     'height';
// EntityScalarAccessExpr returns EntityAccessExpr:
//     entity=[Entity:ID] access+=EntityScalarPropertyAccessSegment |
//     entity=[Entity:ID] access+=EntityVec2PropertyAccessSegment access+=EntityVectorAxisAccessSegment;
// EntityVec2AccessExpr returns EntityAccessExpr:
//     entity=[Entity:ID] access+=EntityVec2PropertyAccessSegment;
// LocalScalarRefExpr: 'local' local=ID;
// ControllerAccessExpr returns ControllerAccessExpr:
//     'controller' controller=[SoundControllerSystem:ID] access+=ControllerAccessSegment;

// ControllerAccessSegment returns Access:
//     ControllerPropertyAccessSegment |
//     ControllerCallAccessSegment;

// ControllerPropertyAccessSegment returns PropertyAccess:
//     '.' member=ControllerPropertyMember;

// ControllerCallAccessSegment returns CallAccess:
//     '.' member=ControllerCallMember '(' ')';

// ControllerPropertyMember returns string:
//     'paused' |
//     'speed' |
//     'volume';

// ControllerCallMember returns string:
//     'duration' |
//     'time';

// EntityScalarPropertyAccessSegment returns PropertyAccess:
//     '.' member=EntityScalarPropertyMember;

// EntityVec2PropertyAccessSegment returns PropertyAccess:
//     '.' member=EntityVec2PropertyMember;

// EntityVectorAxisAccessSegment returns PropertyAccess:
//     '.' member=EntityVectorAxisMember;

// EntityScalarPropertyMember returns string:
//     'angle' |
//     'height' |
//     'opacity' |
//     'radius' |
//     'speed' |
//     'width';

// EntityVec2PropertyMember returns string:
//     'dir' |
//     'pos' |
//     'velocity';

// EntityVectorAxisMember returns string:
//     'x' |
//     'y';

// Event : KeyPressEvent | KeyDownEvent | KeyPressRepeatEvent | TouchStartEvent | DrawEvent | UpdateEvent;

// InputKey returns string:
//     'space' |
//     'left' |
//     'right' |
//     'up' |
//     'down' |
//     'enter' |
//     'escape' |
//     'tab' |
//     'shift' |
//     'control' |
//     'alt' |
//     'meta' |
//     'backspace' |
//     'a' |
//     'b' |
//     'c' |
//     'd' |
//     'e' |
//     'f' |
//     'g' |
//     'h' |
//     'i' |
//     'j' |
//     'k' |
//     'l' |
//     'm' |
//     'n' |
//     'o' |
//     'p' |
//     'q' |
//     'r' |
//     's' |
//     't' |
//     'u' |
//     'v' |
//     'w' |
//     'x' |
//     'y' |
//     'z';

// KeyPressEvent: name=ID 'keyPress' key=InputKey EventCallbacks;
// KeyDownEvent: name=ID 'keyDown' key=InputKey EventCallbacks;
// KeyPressRepeatEvent: name=ID 'keyPressRepeat' key=InputKey EventCallbacks;
// TouchStartEvent: name=ID 'touchStart' EventCallbacks;
// DrawEvent: name=ID 'draw' EventCallbacks;
// UpdateEvent: name=ID 'update' EventCallbacks;

// fragment EventCallbacks:
//     '{' (callbacks+=System';')* '}' ';';

// System:
//     ArrowKeysMovementSystem |
//     ConstantVelocitySystem |
//     CallSystem |
//     DebugLogSystem |
//     DrawRectSystem |
//     DrawTextSystem |
//     IfSystem |
//     KaboomSystem |
//     LetSystem |
//     MoveBySystem |
//     MoveToSystem |
//     PauseSoundSystem |
//     PlaySoundOnceSystem |
//     RotateSystem |
//     SoundControllerSystem |
//     SetSystem |
//     SetVolumeSystem |
//     ResumeSoundSystem |
//     SpinSystem |
//     ToggleSoundSystem;

// ArrowKeysMovementSystem: 'arrowKeysMovement' speed=ScalarExpr;
// ConstantVelocitySystem: 'constantVelocity' velocity=Vec2Expr;
// CallArg:
//     BooleanExpr |
//     ScalarExpr |
//     StringExpr |
//     Vec2CallArg;

// Vec2CallArg: 'vec2' value=Vec2Expr;

// CallTarget:
//     EntityCallTarget |
//     EventCallTarget |
//     SoundControllerCallTarget;

// EntityCallTarget: 'entity' entity=[Entity:ID] '.' method=EntityCallMethod;
// EventCallTarget: 'event' event=[Event:ID] '.' method=EventCallMethod;
// SoundControllerCallTarget: 'controller' controller=[SoundControllerSystem:ID] '.' method=SoundControllerCallMethod;

// EntityCallMethod returns string:
//     'destroy' |
//     'nudge';

// EventCallMethod returns string:
//     'cancel';

// SoundControllerCallMethod returns string:
//     'seek' |
//     'setLabel';

// CallSystem: target=CallTarget '(' (args+=CallArg (',' args+=CallArg)*)? ')';
// DebugLogSystem: 'log' (args+=(STRING)*)?;
// KaboomSystem: 'kaboom' position=Vec2Expr;
// LetSystem: 'let' name=ID value=ScalarExpr;
// MoveBySystem: 'moveBy' by=Vec2Expr;
// MoveToSystem: 'moveTo' position=Vec2Expr;
// PauseSoundSystem: 'pauseSound' controller=[SoundControllerSystem:ID];
// PlaySoundOnceSystem: 'playSoundOnce' sound=[Sound:ID] (options+=SoundOption)*;
// RotateSystem: 'rotateBy' by=ScalarExpr;
// ResumeSoundSystem: 'resumeSound' controller=[SoundControllerSystem:ID];
// SoundControllerSystem:
//     name=ID 'soundController' sound=[Sound:ID] (options+=SoundOption)*;
// SpinSystem: 'spin' speed=ScalarExpr;
// SetSystem: 'set' target=AssignmentTarget value=AssignmentValue;
// SetVolumeSystem: 'setVolume' value=ScalarExpr;
// ToggleSoundSystem: 'toggleSound' controller=[SoundControllerSystem:ID];
// DrawRectSystem:
//     'drawRect'
//     pos=Vec2Expr
//     width=ScalarExpr
//     height=ScalarExpr
//     ('color' color=STRING)?;
// DrawTextSystem:
//     'drawText'
//     content=StringExpr
//     pos=Vec2Expr
//     ('size' size=ScalarExpr)?;

// AssignmentTarget:
//     LocalAssignmentTarget |
//     ControllerAssignmentTarget;

// LocalAssignmentTarget:
//     local=LocalScalarRefExpr;

// ControllerAssignmentTarget:
//     'controller' controller=[SoundControllerSystem:ID] access=ControllerPropertyAccessSegment;

// AssignmentValue:
//     ScalarExpr |
//     BooleanExpr;

// SoundOption:
//     LoopSoundOption |
//     DetuneSoundOption |
//     PausedSoundOption |
//     VolumeSoundOption |
//     SpeedSoundOption;

// LoopSoundOption: {infer LoopSoundOption} 'loop';
// DetuneSoundOption: 'detune' detune=ScalarExpr;
// PausedSoundOption: {infer PausedSoundOption} 'paused';
// VolumeSoundOption: 'volume' volume=ScalarExpr;
// SpeedSoundOption: 'speed' speed=ScalarExpr;

// IfSystem:
//     'if'
//     condition=BooleanExpr
//     '{' (thenBranch+=System ';')* '}'
//     ('else' '{' (elseBranch+=System ';')* '}')?;

// BooleanExpr infers BooleanExpr:
//     BooleanOrExpr;

// BooleanOrExpr infers BooleanExpr:
//     BooleanAndExpr
//     ({infer OrBooleanExpr.left=current} '||' right=BooleanAndExpr)*;

// BooleanAndExpr infers BooleanExpr:
//     BooleanUnaryExpr
//     ({infer AndBooleanExpr.left=current} '&&' right=BooleanUnaryExpr)*;

// BooleanUnaryExpr infers BooleanExpr:
//     {infer NotBooleanExpr} '!' value=BooleanUnaryExpr |
//     BooleanPrimaryExpr;

// BooleanPrimaryExpr infers BooleanExpr:
//     BooleanLiteralExpr |
//     ControllerAccessExpr |
//     ScalarComparisonExpr |
//     '(' BooleanExpr ')';

// BooleanLiteralExpr:
//     {infer BooleanLiteralExpr} value=('true' | 'false');
// ScalarComparisonExpr infers BooleanExpr:
//     ScalarExpr
//     ({infer EqScalarExpr.left=current} '==' right=ScalarExpr
//     | {infer NeScalarExpr.left=current} '!=' right=ScalarExpr
//     | {infer GteScalarExpr.left=current} '>=' right=ScalarExpr
//     | {infer LteScalarExpr.left=current} '<=' right=ScalarExpr
//     | {infer GtScalarExpr.left=current} '>' right=ScalarExpr
//     | {infer LtScalarExpr.left=current} '<' right=ScalarExpr);

// hidden terminal WS: /\s+/;
// terminal ID: /[_a-zA-Z][\w_]*/;
// terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
// terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

// hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
// hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
