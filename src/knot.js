/// 基本函數

export class Knot{
    constructor(name = "New Knot", canMove = true){
        this.id = crypto.randomUUID(),
        this.name = name,
        this.content = "",
        this.children = [],
        this.canMove = canMove
    }

     // 將普通物件還原成 Knot
    static fromJSON(data) {
        const knot = new Knot(data.name, data.canMove);

        knot.id = data.id;
        knot.content = data.content;
        if(data.children)
            knot.children = data.children.map(
                child => Knot.fromJSON(child)
            );

        return knot;
    }

    AddKnot(knot) {
        this.children.push(knot);
        
    }
    deleteKnot(id) {
        const index = this.children.findIndex(
            child => child.id === id
        );

        if (index !== -1) {
            return this.children.splice(index, 1)[0];
        }

        return null;
    }
    
    renameKnot(name){ this.name = name;}
    findKnot(id) {
        if (this.id === id) return this;

        for (const child of this.children) {
            const result = child.findKnot(id);

            if (result) return result;
        }

        return null;
    }
}


