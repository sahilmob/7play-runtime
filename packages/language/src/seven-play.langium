grammar SevenPlay

entry Program:
    (options=Config';')?
    root=Entity';'
    (sprites+=Sprite';')*;


Config:
    'config' '{' 
        (background=STRING';')?
     '}';

Sprite: 'sprite' '{' name=ID';' src=STRING';' '}';

Entity:
    'entity' '{' 
        name=ID';' 
        (children+=Entity';')*
        (events+=Event';')*
        (components+=Component';')*
        (systems+=System';')* 
     '}';

Component: AnchorComponent | DirComponent | SpriteComponent;

AnchorValue returns string:
    'center' |
    'topleft' |
    'topright' |
    'bottomleft' |
    'bottomright';

AnchorComponent: 'anchor' anchor=AnchorValue;

SpriteComponent: 'sprite' spriteRef=[Sprite:ID];

DirComponent: 'dir' Vec2LiteralExpr;

Vec2LiteralExpr: x=INT y=INT;

Event : KeyPressEvent;

InputKey returns string:
    'space' |
    'left' |
    'right' |
    'up' |
    'down' |
    'enter' |
    'escape' |
    'tab' |
    'shift' |
    'control' |
    'alt' |
    'meta' |
    'backspace' |
    'a' |
    'b' |
    'c';

KeyPressEvent: name=ID 'keyPress' key=InputKey  ( '{' (callbacks+=System';')* '}');

System: DebugLogSystem;

DebugLogSystem: 'log' (args+=(STRING)*)?;


hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT returns number: /[0-9]+/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;

