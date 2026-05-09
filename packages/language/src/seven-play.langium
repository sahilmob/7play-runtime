grammar SevenPlay

interface Program {
    config?: Config
    root: Entity
    sprites?: Sprites
}

entry Program returns Program:
    ProgramRootFirst | ProgramConfigFirst | ProgramSpritesFirst;

ProgramRootFirst returns Program:
    root=Entity (config=Config sprites=Sprites | sprites=Sprites config=Config | config=Config | sprites=Sprites)?;

ProgramConfigFirst returns Program:
    config=Config (sprites=Sprites root=Entity | root=Entity sprites=Sprites | root=Entity);

ProgramSpritesFirst returns Program:
    sprites=Sprites (config=Config root=Entity | root=Entity config=Config | root=Entity);



Config:
    'config' '{'
        ConfigSections
    '};';

fragment ConfigSections:
    ('background' background=STRING';')?;

Sprite: name=ID src=STRING;
Sprites: 'sprites' '[' (items+=Sprite';')* '];';


Entity:
    'entity' '{'
        EntitySectionList
        'name' name=ID';'
        EntitySectionList
    '};';

fragment EntitySectionList:
    (EntityChildrenSection | EntityComponentsSection | EntitySystemsSection | EntityEventsSection)*;

fragment EntityChildrenSection:
    'children' '[' (children+=Entity)* '];';

fragment EntityComponentsSection:
    'components' '[' (components+=Component';')* '];';

fragment EntitySystemsSection:
    'systems' '[' (systems+=System';')* '];';

fragment EntityEventsSection:
    'events' '[' (events+=Event)* '];';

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

KeyPressEvent: name=ID 'keyPress' key=InputKey  ( '{' (callbacks+=System';')* '};');

System: DebugLogSystem;

DebugLogSystem: 'log' (args+=(STRING)*)?;


hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT returns number: /[0-9]+/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
